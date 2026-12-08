"use client";

import { useState, type ComponentProps } from "react";
import { Icon } from "./icon";
import { Input } from "./input";

export function PasswordInput(props: Omit<ComponentProps<typeof Input>, "type" | "leadingIcon" | "trailingAction">) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      leadingIcon={<Icon name="lock" />}
      trailingAction={
        <button
          type="button"
          className="field-icon-button"
          aria-label={`${visible ? "Hide" : "Show"} ${props.label.toLowerCase()}`}
          onClick={() => setVisible(!visible)}
        >
          <Icon name={visible ? "eyeOff" : "eye"} />
        </button>
      }
    />
  );
}
