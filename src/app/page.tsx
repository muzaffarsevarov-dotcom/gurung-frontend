import { redirect } from "next/navigation";

/** "/" always opens the Board. */
export default function HomePage(): never {
  redirect("/board");
}
