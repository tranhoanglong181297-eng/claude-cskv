// SERVER ONLY.
import type {
  BaseRecord,
  Repository,
  WritableData,
} from "@/lib/firebase/repository"

type Authored = BaseRecord & { nguoiTao?: string; nguoiCapNhat?: string }

/**
 * Stores who created and last changed a record. Use it below withUpdatedAt,
 * so a save that changes nothing does not replace the last editor.
 */
export function withAuthorNames<T extends Authored>(
  repository: Repository<T>
): Repository<T> {
  const created = (data: WritableData<T>, name: string) =>
    ({ ...data, nguoiTao: name, nguoiCapNhat: name }) as WritableData<T>

  return {
    ...repository,
    create: (data, actor) =>
      repository.create(created(data, actor.email ?? actor.uid), actor),
    createMany: (items, actor) =>
      repository.createMany(
        items.map((item) => created(item, actor.email ?? actor.uid)),
        actor
      ),
    update: (id, patch, actor) =>
      repository.update(
        id,
        { ...patch, nguoiCapNhat: actor.email ?? actor.uid },
        actor
      ),
  }
}
