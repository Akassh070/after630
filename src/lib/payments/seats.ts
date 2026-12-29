import type { Db } from "mongodb";

/**
 * One document per event or trip date, listing every paid seat. Only a payment
 * takes a seat, so nobody can block one for free. Each check-and-take is a
 * single atomic update of that document, so two people never get the same one.
 */
type Sale = { id: string; seats: number };
export type SeatDoc = { _id: string; sales: Sale[] };

const collection = (db: Db) => db.collection<SeatDoc>("seats_sold");

export async function seatsSold(db: Db, key: string): Promise<number> {
  const doc = await collection(db).findOne({ _id: key });
  return (doc?.sales ?? []).reduce((sum, { seats }) => sum + seats, 0);
}

/** Takes the seats if they're free. Safe to repeat for the same id. */
export async function takeSeats(db: Db, key: string, capacity: number, sale: Sale): Promise<boolean> {
  await collection(db).updateOne({ _id: key }, { $setOnInsert: { sales: [] } }, { upsert: true })
    .catch((error: { code?: number }) => { if (error.code !== 11000) throw error; }); // someone else just created it
  const others = { $filter: { input: "$sales", as: "sale", cond: { $ne: ["$$sale.id", { $literal: sale.id }] } } };
  const result = await collection(db).updateOne(
    { _id: key, $expr: { $lte: [{ $add: [{ $sum: { $map: { input: others, as: "s", in: "$$s.seats" } } }, sale.seats] }, capacity] } },
    [{ $set: { sales: { $concatArrays: [others, [{ $literal: sale }]] } } }],
  );
  return result.matchedCount === 1;
}

export async function releaseSeats(db: Db, key: string, id: string): Promise<void> {
  await collection(db).updateOne({ _id: key }, { $pull: { sales: { id } } });
}
