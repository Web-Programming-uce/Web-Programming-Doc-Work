# WP-103 form comparison

Measured on Windows with Node.js 24.24.0, pnpm 12.25.1, Vite 8.3.7, React 19.3.1, Vitest 5.1.2, jsdom 31.0.1 and Zod 4.1.12. Both harnesses use the same two fields, schema, messages, React runtime, DOM markup, production Vite defaults and scripted interaction sequence. Build figures are total JavaScript bytes including React and Zod. Gzip figures sum Node zlib gzip sizes for all emitted chunks.

| Library | Minified bytes | Gzip bytes | Cumulative Profiler commits after mount, invalid submit, two changes, valid submit |
| --- | ---: | ---: | --- |
| React Hook Form 7.62.0 with resolvers 5.2.2 | 290,004 | 88,513 | 2, 3, 5, 6 |
| Formik 2.4.9 | 301,955 | 91,182 | 1, 3, 5, 7 |

Formik added 11,951 bytes minified and 2,669 bytes gzip in this harness. These are independent app builds and include the adapters used here. They do not measure the marginal cost of adding either library to the complete SkillCheck application. The commit counts are for a development test render with async updates flushed after each action. They do not measure render time or keyboard latency.

Both experiments passed the same invalid and valid submits. Both assert a linked validation message through `aria-describedby`, two announced errors and eventual error removal. The harness uses accessible native controls and shared markup. The WP-101 and WP-103 product screens supply their own server-error mapping through RHF `setError` and Formik `setErrors`. Manual assistive technology parity remains pending.

React Hook Form keeps field bindings concise for session and preferences forms and uses the existing Zod resolver. Formik exposes values and submission state through a single component API and requires an explicit Zod issue-to-field mapping. Both accept shared components that forward the labelling, error and field attributes. The administrative implementation composes Formik fields with the shared Modal and Button. Keep RHF for existing forms and use Formik for the assigned challenge dialog. The isolated measurements favor RHF on size. The one-commit difference in this interaction is too small to generalize to larger forms.

## Reproduction

Create the following files in a temporary `apps/web/bench-tmp` directory. Use equivalent entry files for both builds, substituting `./formik` in `formik-entry.tsx` and `./rhf` in `rhf-entry.tsx`.

```tsx
import { createRoot } from "react-dom/client";
import { Bench } from "./rhf";
const root = document.createElement("div");
document.body.append(root);
createRoot(root).render(<Bench save={(values) => { root.dataset.saved = values.title; }} />);
```

### shared.tsx

```tsx
import { z } from "zod";
import type { InputHTMLAttributes } from "react";
export const schema = z.object({ title: z.string().min(3, "Enter at least 3 characters"), email: z.email("Enter a valid email") });
export const defaults = { title: "", email: "" };
export function Fields({ field, errors }: {
  field: (name: "title" | "email") => InputHTMLAttributes<HTMLInputElement>;
  errors: Partial<Record<"title" | "email", string>>;
}) {
  return <>{(["title", "email"] as const).map((name) => <div key={name}>
    <label htmlFor={name}>{name}</label><input id={name} {...field(name)} aria-invalid={!!errors[name]}
      aria-describedby={errors[name] ? name + "-error" : undefined} />
    {errors[name] && <p id={name + "-error"} role="alert">{errors[name]}</p>}
  </div>)}<button type="submit">Save</button></>;
}
```

### rhf.tsx

```tsx
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { defaults, Fields, schema } from "./shared";
export function Bench({ save }: { save: (values: typeof defaults) => void }) {
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: defaults, resolver: zodResolver(schema) });
  return <form noValidate onSubmit={handleSubmit(save)}>
    <Fields field={register} errors={{ title: errors.title?.message, email: errors.email?.message }} />
  </form>;
}
```

### formik.tsx

```tsx
import { useFormik } from "formik";
import { defaults, Fields, schema } from "./shared";
export function Bench({ save }: { save: (values: typeof defaults) => void }) {
  const form = useFormik({
    initialValues: defaults, validateOnBlur: false, validateOnChange: false, onSubmit: save,
    validate: (values) => {
      const result = schema.safeParse(values);
      if (result.success) return {};
      return Object.fromEntries(result.error.issues.map(({ path, message }) => [path[0], message]));
    },
  });
  return <form noValidate onSubmit={form.handleSubmit}><Fields field={form.getFieldProps} errors={form.errors} /></form>;
}
```

### bench.test.tsx

```tsx
import { appendFileSync } from "node:fs";
import { Profiler } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Bench as Rhf } from "./rhf";
import { Bench as Formik } from "./formik";

it.each([["RHF", Rhf], ["Formik", Formik]] as const)("measures %s", async (label, Bench) => {
  let commits = 0;
  const stages: number[] = [];
  const save = vi.fn();
  render(<Profiler id={label} onRender={() => { commits++; }}><Bench save={save} /></Profiler>);
  stages.push(commits);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Save" })); });
  expect(screen.getAllByRole("alert")).toHaveLength(2);
  expect(screen.getByLabelText("title").getAttribute("aria-describedby")).toBe("title-error");
  stages.push(commits);
  for (const [name, value] of [["title", "Study plan"], ["email", "demo@example.test"]]) {
    await act(async () => { fireEvent.change(screen.getByLabelText(name), { target: { value } }); });
  }
  stages.push(commits);
  await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Save" })); });
  expect(save.mock.calls[0][0]).toEqual({ title: "Study plan", email: "demo@example.test" });
  expect(screen.queryByRole("alert")).toBeNull();
  stages.push(commits);
  appendFileSync("bench-tmp/commits.txt", `${label} ${JSON.stringify(stages)}\n`);
});
```

### size.mjs

```js
import { gzipSync } from "node:zlib";
import { build } from "vite";
import react from "@vitejs/plugin-react";
for (const name of ["rhf", "formik"]) {
  const { output } = await build({
    configFile: false, plugins: [react()], logLevel: "error",
    build: { write: false, rolldownOptions: { input: `bench-tmp/${name}-entry.tsx` } },
  });
  const chunks = output.filter(({ type }) => type === "chunk");
  console.log(name, chunks.reduce((total, { code }) => total + Buffer.byteLength(code), 0),
    chunks.reduce((total, { code }) => total + gzipSync(code).length, 0));
}
```

From the repository root, run the commands below against a fresh temporary folder. Remove the temporary sources and output afterward.

```powershell
pnpm install --frozen-lockfile
pnpm --dir apps/web exec node bench-tmp/size.mjs
pnpm --dir apps/web exec vitest run bench-tmp/bench.test.tsx
Get-Content apps/web/bench-tmp/commits.txt
```
