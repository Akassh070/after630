"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireOwner, requireStaff } from "@/lib/admin/auth";
import { addInterested, removeInterested } from "@/lib/admin/interested";
import { writeLog } from "@/lib/admin/users";
import { bookingsIn, type PayMethod } from "@/lib/payments/bookings";
import {
  addManualBooking, cancelSeats, dropRefund, editBooking, eraseBooking, holdSeats, markArrival, markTold, moveBooking, PROBLEMS, refundBooking, releaseHold,
  type Done, type EditForm,
} from "@/lib/payments/manage";
import { paymentsService } from "@/lib/payments/service";
import type { FormState } from "./actions";

/** What the admin panel does with bookings. Like in actions.ts, each one checks the login and distrusts its input. */
export type Answer = { error?: string };
const str = (value: unknown, max = 200) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : -1);
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.slice(0, 40).map((item) => (item && typeof item === "object" ? item : {})) : []);
const field = (form: FormData, name: string, max?: number) => str(form.get(name), max);

/** Writes the log, shows the new state, and puts any problem in words. The log names bookings by code only: names can be deleted. */
async function finish(result: Done, what: string): Promise<Answer> {
  if (!result.ok) return { error: PROBLEMS[result.reason] };
  const { db, session } = await requireOwner();
  await writeLog(db, session.user, what);
  refresh();
  return {};
}
async function codeOf(id: string) {
  const { db } = await requireOwner();
  return (await bookingsIn(db).findOne({ _id: str(id) }, { projection: { code: 1 } }))?.code ?? "a booking";
}
/** Cashfree, when it's set up. */
const gateway = async () => (await paymentsService())?.gateway ?? null;

export async function newBooking(_: FormState, form: FormData): Promise<FormState> {
  const { db, session } = await requireOwner();
  const [itemKey, option] = field(form, "item").split("|");
  const names = form.getAll("otherName").map((name) => str(name));
  const ages = form.getAll("otherAge").map(Number);
  const result = await addManualBooking(db, {
    itemKey, option: Number(option), name: field(form, "name"), phone: field(form, "phone"), age: Number(field(form, "age")), profession: field(form, "profession"),
    others: names.map((name, i) => ({ name, age: ages[i] })), amountINR: Number(field(form, "amount") || 0),
    payMethod: field(form, "payMethod") as PayMethod, note: field(form, "note", 1_000),
  });
  if (!result.ok) return { error: PROBLEMS[result.reason] };
  await writeLog(db, session.user, `Added booking ${await codeOf(result.id!)}`);
  redirect(`/admin/bookings/${result.id}`);
}

export async function saveBooking(id: string, rev: number, form: EditForm): Promise<Answer> {
  const { db } = await requireOwner();
  const result = await editBooking(db, str(id), num(rev), {
    name: str(form?.name), phone: str(form?.phone), note: str(form?.note, 1_000), guests: list(form?.guests).map(({ name, age }) => ({ name: str(name), age: num(age) })),
  });
  return finish(result, `Changed the details of ${await codeOf(id)}`);
}

export async function cancelPeople(id: string, rev: number, who: number[]): Promise<Answer> {
  const { db } = await requireOwner();
  const people = Array.isArray(who) ? who.map(num) : [];
  return finish(await cancelSeats(db, str(id), num(rev), people), `Cancelled ${people.length} ${people.length === 1 ? "seat" : "seats"} of ${await codeOf(id)}`);
}

export async function move(id: string, rev: number, target: string): Promise<Answer> {
  const { db } = await requireOwner();
  const [itemKey, option] = str(target).split("|");
  return finish(await moveBooking(db, str(id), num(rev), itemKey, Number(option)), `Moved ${await codeOf(id)}`);
}

export async function sendRefund(id: string, rev: number, amountINR: number): Promise<Answer> {
  const { db, session } = await requireOwner();
  const result = await refundBooking({ db, gateway: await gateway() }, str(id), num(rev), num(amountINR), session.user);
  return finish(result, `Refunded ₹${num(amountINR).toLocaleString("en-IN")} for ${await codeOf(id)}`);
}

export async function stopRefund(id: string, refundId: string): Promise<Answer> {
  const { db } = await requireOwner();
  const cashfree = await gateway();
  if (!cashfree) return { error: PROBLEMS.not_now };
  return finish(await dropRefund({ db, gateway: cashfree }, str(id), str(refundId)), `Stopped a refund for ${await codeOf(id)} that Cashfree didn’t accept`);
}

export async function erase(id: string, rev: number): Promise<Answer> {
  const { db } = await requireOwner();
  return finish(await eraseBooking(db, str(id), num(rev)), `Deleted the personal details of ${await codeOf(id)}`);
}

export async function told(id: string): Promise<Answer> {
  const { db } = await requireOwner();
  return finish(await markTold(db, str(id)), `Told the people of ${await codeOf(id)}`);
}

export async function hold(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireOwner();
  const seats = Number(field(form, "seats"));
  return finish(await holdSeats(db, field(form, "item"), seats, field(form, "note")), `Kept back ${seats} ${seats === 1 ? "seat" : "seats"}`);
}

export async function unhold(itemKey: string, holdId: string) {
  const { db } = await requireOwner();
  await finish(await releaseHold(db, str(itemKey), str(holdId)), "Opened seats that were kept back");
}

/** Helpers can use this one. */
export async function markGuest(code: string, index: number, arrival: "arrived" | "refused" | null): Promise<Answer> {
  const { db } = await requireStaff();
  const result = await markArrival(db, str(code), num(index), arrival === "arrived" || arrival === "refused" ? arrival : null);
  refresh();
  return result.ok ? {} : { error: PROBLEMS[result.reason] };
}

export async function newInterested(_: FormState, form: FormData): Promise<FormState> {
  const { db } = await requireOwner();
  const ok = await addInterested(db, { name: field(form, "name"), phone: field(form, "phone"), about: field(form, "about"), note: field(form, "note", 500) });
  if (!ok) return { error: "Enter a name and a 10-digit Indian mobile number." };
  refresh();
  return { done: "Added." };
}

export async function deleteInterested(id: string) {
  const { db } = await requireOwner();
  await removeInterested(db, str(id));
  refresh();
}
