import type { OrderStatusHistoryEntity } from "../../types/entities";
import { userRepository } from "../../repository/user.repository";

const ASSIGN_NOTE = /^Phân công người giao hàng #(\d+)$/;
const REASSIGN_NOTE =
  /^Đổi người giao hàng từ #(\d+) sang #(\d+)$/;

function collectShipperIdsFromNotes(
  history: OrderStatusHistoryEntity[],
): string[] {
  const ids = new Set<string>();
  for (const row of history) {
    const note = row.note?.trim();
    if (!note) continue;
    let match = note.match(ASSIGN_NOTE);
    if (match) {
      ids.add(match[1]);
      continue;
    }
    match = note.match(REASSIGN_NOTE);
    if (match) {
      ids.add(match[1]);
      ids.add(match[2]);
      continue;
    }
    const re = /#(\d+)/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(note)) !== null) ids.add(m[1]);
  }
  return [...ids];
}

async function loadShipperNameMap(
  ids: string[],
): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  await Promise.all(
    ids.map(async (id) => {
      const u = await userRepository.findAdminUser(id);
      const name = u?.name?.trim();
      if (name) map.set(id, name);
    }),
  );
  return map;
}

/** Thay `#id` bằng tên shipper; không có tên thì bỏ `#id` (không hiển thị mã nội bộ). */
export function formatShipperIdNote(
  note: string,
  names: Map<string, string>,
): string {
  const trimmed = note.trim();
  const assign = trimmed.match(ASSIGN_NOTE);
  if (assign) {
    const n = names.get(assign[1]);
    return n ? `Phân công người giao hàng: ${n}` : "Phân công người giao hàng";
  }
  const reassign = trimmed.match(REASSIGN_NOTE);
  if (reassign) {
    const from = names.get(reassign[1]);
    const to = names.get(reassign[2]);
    if (from && to) return `Đổi người giao hàng từ ${from} sang ${to}`;
    if (to) return `Đổi người giao hàng sang ${to}`;
    if (from) return `Đổi người giao hàng (từ ${from})`;
    return "Đổi người giao hàng";
  }
  return trimmed
    .replace(/#(\d+)/g, (_, id: string) => names.get(id) ?? "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export async function enrichOrderStatusHistoryNotes(
  history: OrderStatusHistoryEntity[],
): Promise<OrderStatusHistoryEntity[]> {
  if (!history.length) return history;
  const ids = collectShipperIdsFromNotes(history);
  if (ids.length === 0) return history;
  const names = await loadShipperNameMap(ids);
  return history.map((row) => {
    if (!row.note) return row;
    return { ...row, note: formatShipperIdNote(row.note, names) };
  });
}

export function shipperAssignmentHistoryNote(
  shipperName: string | null | undefined,
  customNote?: string,
): string {
  const custom = customNote?.trim();
  if (custom) return custom;
  const name = shipperName?.trim();
  return name ? `Phân công người giao hàng: ${name}` : "Phân công người giao hàng";
}

export function shipperReassignmentHistoryNote(
  toShipperName: string | null | undefined,
  fromShipperName?: string | null,
  customNote?: string,
): string {
  const custom = customNote?.trim();
  if (custom) return custom;
  const toName = toShipperName?.trim();
  const fromName = fromShipperName?.trim();
  if (fromName && toName) {
    return `Đổi người giao hàng từ ${fromName} sang ${toName}`;
  }
  if (toName) return `Đổi người giao hàng sang ${toName}`;
  return "Đổi người giao hàng";
}

export async function resolveShipperDisplayName(
  shipperId: string | null | undefined,
): Promise<string | null> {
  if (!shipperId) return null;
  const u = await userRepository.findAdminUser(String(shipperId));
  return u?.name?.trim() || null;
}