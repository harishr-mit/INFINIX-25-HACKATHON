"use client";
import { useFormStatus } from "react-dom";

/** Plain <button> that disables itself while its parent server-action form is submitting. */
export function SubmitBtn(props: React.ComponentProps<"button">) {
  const { pending } = useFormStatus();
  return <button {...props} disabled={pending || props.disabled} aria-busy={pending} className={`${props.className ?? ""} disabled:cursor-wait disabled:opacity-50`} />;
}
