// The list pages of "Cá nhân" behind /api/ca-nhan/:muc.
import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"

import {
  fail,
  notFound,
  ok,
  parseBody,
  validate,
  withAuth,
  type ApiErrors,
} from "@/lib/api/route-helpers"
import { createExcelHandlersFor } from "@/lib/excel/handlers"
import type { SheetSpec } from "@/lib/excel/sheet"
import type { Repository, WritableData } from "@/lib/firebase/repository"
import { requireUnlock } from "@/modules/ca-nhan/services/ca-nhan-access"
import {
  bangCapSheet,
  congTacSheet,
  giaDinhSheet,
  keKhaiSheet,
  khenThuongSheet,
  thangCapSheet,
  xepLoaiSheet,
} from "@/modules/ca-nhan/services/ca-nhan-excel"
import {
  bangCapOf,
  congTacOf,
  giaDinhOf,
  keKhaiOf,
  khenThuongOf,
  readDanhMuc,
  thangCapOf,
  xepLoaiOf,
} from "@/modules/ca-nhan/services/ca-nhan-repositories"
import { oneAtATime } from "@/modules/ca-nhan/services/owned-repository"
import {
  resolveTep,
  tepResponse,
} from "@/modules/ca-nhan/services/tep-services"
import type { OwnedRecord } from "@/modules/ca-nhan/services/types/field-schemas"
import type { KeKhaiInput } from "@/modules/ca-nhan/services/types/tai-san-types"
import type {
  TepDinhKem,
  TepInput,
} from "@/modules/ca-nhan/services/types/tep-types"
import type { XepLoaiInput } from "@/modules/ca-nhan/services/types/xep-loai-types"

type Params = { muc: string; id: string; tepId: string }

const access = { guard: requireUnlock }
const anyObject = z.record(z.string(), z.unknown())

function createSection<
  T extends OwnedRecord & { tepDinhKem?: TepDinhKem[] },
  TInput extends object,
>({
  repositoryOf,
  sheetOf,
  noun,
  hasFiles = true,
  check,
}: {
  repositoryOf: (uid: string) => Repository<T>
  sheetOf: (uid: string) => Promise<SheetSpec<T, TInput>>
  /** Lower-case noun used in the messages. */
  noun: string
  hasFiles?: boolean
  /** Rules that need the user's other data. `id` is the record being edited. */
  check?: (
    input: TInput,
    uid: string,
    id?: string
  ) => Promise<ApiErrors | null>
}) {
  const newFiles = (input: TInput) =>
    (input as { tepDinhKem?: TepInput[] }).tepDinhKem
  const missing = () => notFound(`Không tìm thấy ${noun}`)
  const toData = (input: TInput, tepDinhKem: TepDinhKem[]) =>
    ({
      ...input,
      ...(hasFiles ? { tepDinhKem } : {}),
    }) as unknown as WritableData<T>

  const list = withAuth<Params>(
    async (_request, { actor }) => ok(await repositoryOf(actor.uid).list()),
    access
  )

  const create = withAuth<Params>(async (request, { actor }) => {
    const { schema } = await sheetOf(actor.uid)
    const parsed = await parseBody(request, schema)
    if ("response" in parsed) return parsed.response

    return oneAtATime(actor.uid, async () => {
      const errors = await check?.(parsed.data, actor.uid)
      if (errors) return fail("Dữ liệu không hợp lệ", 400, errors)
      const tep = await resolveTep(newFiles(parsed.data))
      if ("response" in tep) return tep.response
      const record = await tep.commit(() =>
        repositoryOf(actor.uid).create(toData(parsed.data, tep.files), actor)
      )
      return ok(record, `Đã thêm ${noun}`, 201)
    })
  }, access)

  const update = withAuth<Params>(async (request, { params, actor }) => {
    const body = await parseBody(request, anyObject)
    if ("response" in body) return body.response
    const { schema } = await sheetOf(actor.uid)

    return oneAtATime(actor.uid, async () => {
      const repository = repositoryOf(actor.uid)
      const existing = await repository.getById(params.id)
      if (!existing) return missing()

      // Validate the record as it will look after the update.
      const parsed = validate({ ...existing, ...body.data }, schema)
      if ("response" in parsed) return parsed.response
      const errors = await check?.(parsed.data, actor.uid, params.id)
      if (errors) return fail("Dữ liệu không hợp lệ", 400, errors)

      const tep = await resolveTep(
        newFiles(parsed.data),
        existing.tepDinhKem
      )
      if ("response" in tep) return tep.response
      const record = await tep.commit(() =>
        repository.update(params.id, toData(parsed.data, tep.files), actor)
      )
      return record ? ok(record, `Đã cập nhật ${noun}`) : missing()
    })
  }, access)

  const remove = withAuth<Params>(async (_request, { params, actor }) => {
    const removed = await repositoryOf(actor.uid).remove(params.id, actor)
    return removed ? ok({ id: params.id }, `Đã xóa ${noun}`) : missing()
  }, access)

  const file = withAuth<Params>(async (_request, { params, actor }) => {
    const record = await repositoryOf(actor.uid).getById(params.id)
    // Only files of this record, which belongs to this user.
    return tepResponse(
      record?.tepDinhKem?.find((tep) => tep.id === params.tepId)
    )
  }, access)

  const excel = createExcelHandlersFor(
    async (actor) => ({
      spec: await sheetOf(actor.uid),
      repository: repositoryOf(actor.uid),
    }),
    access,
    oneAtATime
  )

  const run =
    (handler: typeof excel.template) =>
    (request: NextRequest, { params }: { params: Promise<Params> }) =>
      handler(request, { params: params as unknown as Promise<never> })

  return {
    list,
    create,
    update,
    remove,
    file,
    exportFields: run(excel.exportFields),
    exportRecords: run(excel.exportRecords),
    template: run(excel.template),
    importRecords: run(excel.importRecords),
  }
}

/** One declaration per year, using the user's own lists. */
async function checkKeKhai(
  input: KeKhaiInput,
  uid: string,
  id?: string
): Promise<ApiErrors | null> {
  const [records, danhMuc] = await Promise.all([
    keKhaiOf(uid).list(),
    readDanhMuc(uid),
  ])
  if (records.some((record) => record.nam === input.nam && record.id !== id)) {
    return { nam: [`Đã có bản kê khai năm ${input.nam}`] }
  }
  if (!danhMuc.loaiKeKhai.some((loai) => loai.value === input.loaiKeKhai)) {
    return { loaiKeKhai: ["Loại kê khai không có trong danh mục"] }
  }
  const unknown = (input.taiSan ?? []).findIndex(
    (item) => !danhMuc.nhomTaiSan.some((nhom) => nhom.value === item.nhom)
  )
  return unknown >= 0
    ? {
        taiSan: [`Tài sản ${unknown + 1}: nhóm tài sản không có trong danh mục`],
      }
    : null
}

/** One record per year. */
async function checkXepLoai(
  input: XepLoaiInput,
  uid: string,
  id?: string
): Promise<ApiErrors | null> {
  const records = await xepLoaiOf(uid).list()
  return records.some((record) => record.nam === input.nam && record.id !== id)
    ? { nam: [`Đã có xếp loại năm ${input.nam}`] }
    : null
}

const sections = {
  "qua-trinh-cong-tac": createSection({
    repositoryOf: congTacOf,
    sheetOf: async () => congTacSheet,
    noun: "quá trình công tác",
  }),
  "xep-loai-hang-nam": createSection({
    repositoryOf: xepLoaiOf,
    sheetOf: async () => xepLoaiSheet,
    noun: "xếp loại hàng năm",
    check: checkXepLoai,
  }),
  "thang-cap-bac-ham": createSection({
    repositoryOf: thangCapOf,
    sheetOf: async () => thangCapSheet,
    noun: "quyết định cấp bậc hàm",
  }),
  "bang-cap": createSection({
    repositoryOf: bangCapOf,
    sheetOf: async () => bangCapSheet,
    noun: "bằng cấp",
  }),
  "khen-thuong": createSection({
    repositoryOf: khenThuongOf,
    sheetOf: async () => khenThuongSheet,
    noun: "khen thưởng",
  }),
  "ke-khai-tai-san": createSection({
    repositoryOf: keKhaiOf,
    sheetOf: async (uid) => keKhaiSheet(await readDanhMuc(uid)),
    noun: "bản kê khai",
    check: checkKeKhai,
  }),
  "gia-dinh": createSection({
    repositoryOf: giaDinhOf,
    sheetOf: async () => giaDinhSheet,
    noun: "thành viên gia đình",
    hasFiles: false,
  }),
}

type Section = (typeof sections)["bang-cap"]

/** Route handler that calls `action` of the section named in the URL. */
export const forSection =
  (action: keyof Section) =>
  async (
    request: NextRequest,
    context: { params: Promise<unknown> }
  ): Promise<NextResponse> => {
    const params = context.params as Promise<Params>
    const { muc } = await params
    return Object.keys(sections).includes(muc)
      ? sections[muc as keyof typeof sections][action](request, { params })
      : notFound("Không tìm thấy mục dữ liệu")
  }
