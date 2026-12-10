import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import { Button, Checkbox, Select, TextField } from "@skillcheck/ui";

afterEach(cleanup);

it("renders native buttons with all variants and sizes", () => {
  const onClick = vi.fn();
  render(
    <>
      <Button onClick={onClick}>Continue</Button>
      <Button variant="secondary" size="sm" type="submit" name="action">Submit</Button>
      <Button variant="ghost" size="lg">Back</Button>
      <Button variant="danger">Delete</Button>
    </>,
  );

  expect(screen.getByRole("button", { name: "Continue" }).getAttribute("type")).toBe("button");
  expect(screen.getByRole("button", { name: "Continue" }).dataset).toMatchObject({
    variant: "primary", size: "md",
  });
  const submit = screen.getByRole("button", { name: "Submit" });
  expect(submit.getAttribute("type")).toBe("submit");
  expect(submit.getAttribute("name")).toBe("action");
  expect(submit.dataset).toMatchObject({ variant: "secondary", size: "sm" });
  expect(screen.getByRole("button", { name: "Back" }).dataset).toMatchObject({
    variant: "ghost", size: "lg",
  });
  expect(screen.getByRole("button", { name: "Delete" }).dataset.variant).toBe("danger");
});

it("prevents pointer, keyboard and submit activation while loading or disabled", async () => {
  const user = userEvent.setup();
  const onClick = vi.fn();
  const onSubmit = vi.fn((event) => event.preventDefault());
  const { rerender } = render(
    <form onSubmit={onSubmit}>
      <Button loading onClick={onClick} type="submit">Save</Button>
      <Button disabled onClick={onClick}>Blocked</Button>
    </form>,
  );
  const save = screen.getByRole<HTMLButtonElement>("button", { name: "Save" });
  expect(save.disabled).toBe(true);
  expect(save.getAttribute("aria-busy")).toBe("true");
  await user.click(save);
  await user.tab();
  await user.keyboard("{Enter} ");
  await user.click(screen.getByRole("button", { name: "Blocked" }));
  expect(onClick).not.toHaveBeenCalled();
  expect(onSubmit).not.toHaveBeenCalled();

  rerender(<form onSubmit={onSubmit}><Button onClick={onClick} type="submit">Save</Button></form>);
  await user.tab();
  expect(document.activeElement).toBe(save);
  await user.keyboard("{Enter}");
  expect(onClick).toHaveBeenCalledOnce();
  expect(onSubmit).toHaveBeenCalledOnce();
});

it("associates help, errors, and caller descriptions with each form field", () => {
  const { rerender } = render(
    <>
      <span id="external">Account details</span>
      <TextField id="mail" label="Email" helpText="Use your school email." error="Enter an email."
        aria-describedby="external" required />
      <Select label="Language" helpText="Challenge language." error="Choose an option." required>
        <option value="">Choose</option>
      </Select>
      <Checkbox label="Accept access rules" error="Acceptance is required." required />
    </>,
  );
  const email = screen.getByRole<HTMLInputElement>("textbox", { name: "Email" });
  expect(email.id).toBe("mail");
  expect(email.labels?.[0].htmlFor).toBe("mail");
  expect(screen.getByRole("textbox", {
    name: "Email", description: "Account details Use your school email. Enter an email.",
  })).toBe(email);
  const language = screen.getByRole<HTMLSelectElement>("combobox", {
    name: "Language", description: "Challenge language. Choose an option.",
  });
  expect(language.labels?.[0].htmlFor).toBe(language.id);
  const checkbox = screen.getByRole<HTMLInputElement>("checkbox", {
    name: "Accept access rules", description: "Acceptance is required.",
  });
  for (const field of [email, language, checkbox]) {
    expect(field.required).toBe(true);
    expect(field.getAttribute("aria-invalid")).toBe("true");
  }
  rerender(<TextField label="Email" aria-invalid="grammar" />);
  const updated = screen.getByRole("textbox", { name: "Email" });
  expect(updated.getAttribute("aria-invalid")).toBe("grammar");
  expect(updated.hasAttribute("aria-describedby")).toBe(false);
});

it("forwards native refs, names, events and unmanaged values for register-style bindings", async () => {
  const user = userEvent.setup();
  const emailRef = vi.fn();
  const changed = vi.fn();
  const blurred = vi.fn();
  const selectRef = createRef<HTMLSelectElement>();
  const checkboxRef = createRef<HTMLInputElement>();
  render(
    <form aria-label="Practice">
      <TextField label="Email" type="email" defaultValue="a@example.com"
        {...{ name: "email", ref: emailRef, onChange: changed, onBlur: blurred }} />
      <Select label="Language" ref={selectRef} name="language" defaultValue="es">
        <option value="es">Spanish</option><option value="en">English</option>
      </Select>
      <Checkbox label="Share" ref={checkboxRef} name="share" value="yes" />
    </form>,
  );

  const email = screen.getByRole("textbox", { name: "Email" });
  expect(emailRef.mock.calls[0][0]).toBe(email);
  await user.tab();
  expect(document.activeElement).toBe(email);
  await user.clear(email);
  await user.type(email, "b@example.com");
  expect(changed).toHaveBeenCalled();
  await user.tab();
  expect(blurred).toHaveBeenCalledOnce();
  expect(document.activeElement).toBe(selectRef.current);
  await user.selectOptions(selectRef.current!, "en");
  await user.tab();
  expect(document.activeElement).toBe(checkboxRef.current);
  await user.keyboard(" ");
  const form = screen.getByRole<HTMLFormElement>("form", { name: "Practice" });
  expect(Object.fromEntries(new FormData(form))).toEqual({
    email: "b@example.com", language: "en", share: "yes",
  });
});

it("accepts controlled bindings, supports label activation, and skips disabled controls", async () => {
  const user = userEvent.setup();
  function Form() {
    const [value, setValue] = useState("Initial");
    const [selection, setSelection] = useState("one");
    const [checked, setChecked] = useState(false);
    return (
      <>
        <TextField label="Title" disabled name="title" value={value} onChange={(e) => setValue(e.target.value)} />
        <Select label="Option" name="option" value={selection} onChange={(e) => setSelection(e.target.value)}>
          <option value="one">One</option><option value="two">Two</option>
        </Select>
        <Checkbox label="Remember" name="remember" checked={checked}
          onChange={(e) => setChecked(e.target.checked)} />
        <Checkbox label="Locked" disabled />
        <Select label="Locked option" disabled><option>One</option></Select>
      </>
    );
  }
  render(<Form />);
  await user.tab();
  const select = screen.getByRole<HTMLSelectElement>("combobox", { name: "Option" });
  expect(document.activeElement).toBe(select);
  await user.selectOptions(select, "two");
  expect(select.value).toBe("two");
  await user.click(screen.getByText("Remember"));
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Remember" }).checked).toBe(true);
  await user.click(screen.getByText("Locked"));
  expect(screen.getByRole<HTMLInputElement>("checkbox", { name: "Locked" }).checked).toBe(false);
  expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Locked option" }).disabled).toBe(true);
});
