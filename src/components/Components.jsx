import ComponentStyles from "@/assets/stylesheets/modules/components.module.scss";

import {forwardRef, useState} from "react";
import {Link} from "wouter";
import {CreateModuleClassMatcher, JoinClassNames} from "@/utils/Helpers";
import {observer} from "mobx-react";
import {InputWrapper, Loader, RingProgress, TextInput} from "@mantine/core";
import ImageIcon from "@/components/ImageIcon";

import CopyIcon from "@/assets/icons/copy.svg";
import PlusIcon from "@/assets/icons/plus-square.svg";
import MinusIcon from "@/assets/icons/minus-square.svg";

const S = CreateModuleClassMatcher(ComponentStyles);

export const Linkish = forwardRef(function Linkish({
  to,
  href,
  target="_blank",
  rel="noopener",
  onClick,
  disabled,
  divButton=false,
  ...props
}, ref) {
  if(!disabled && (href || to)) {
    // a tags don't have :disabled
    if(href) {
      return <a href={href} target={target} rel={rel} onClick={onClick} ref={ref} {...props} />;
    } else if(to) {
      return <Link href={to} onClick={onClick} ref={ref} {...props} />;
    }
  } else if(onClick || props.type === "submit") {
    if(divButton) {
      return <div role="button" tabIndex={0} aria-disabled={disabled} onClick={!disabled ? onClick : undefined} ref={ref} {...props} />;
    } else {
      return <button disabled={disabled} onClick={onClick} ref={ref} {...props} />;
    }
  } else if(disabled) {
    return <button disabled ref={ref} {...props} />;
  } else {
    return <div ref={ref} {...props} />;
  }
});

export const Button = observer(({
  onClick,
  loading,
  variant="primary",
  size="md",
  className="",
  children,
  leftIcon,
  rightIcon,
  hidden,
  disabled,
  progress,
  ...props
}) => {
  const [clickLoading, setClickLoading] = useState(false);

  if(hidden) { return null; }

  const isLoading = typeof progress !== "undefined" ||
    (typeof loading === "boolean" ? loading : clickLoading);

  return (
    <Linkish
      {...props}
      draggable={false}
      disabled={disabled}
      onClick={
        !onClick || disabled || isLoading || clickLoading ? null :
          async event => {
            if(clickLoading) { return; }

            setClickLoading(true);

            try {
              await onClick?.(event);
            } finally {
              setClickLoading(false);
            }
          }
      }
      className={JoinClassNames(
        S(
          "button",
          `button--${variant || "primary"}`,
          `button--size-${size || "md"}`,
          disabled ? "button--disabled" : "",
          loading || isLoading ? "button--loading" : ""
        ),
        className
      )}
    >
      <div className={S("button__children")}>
        {
          !leftIcon ? null :
            <ImageIcon icon={leftIcon} className={S("button__inline-icon")} />
        }
        {children}
        {
          !rightIcon ? null :
            <ImageIcon icon={rightIcon} className={S("button__inline-icon")} />
        }
      </div>
      {
        typeof progress !== "undefined" ?
          <RingProgress
            size={22}
            thickness={2}
            sections={[{
              value: progress,
              color: ["primary", "secondary"].includes(variant) ? "white" :
                ["outline", "icon"].includes(variant) ? "var(--color-text-highlight)" :
                  "var(--color-icon)"
            }]}
            className={S("button__loader")}
          /> :
          <Loader
            color={
              ["primary", "secondary"].includes(variant) ? "white" :
                ["outline", "icon"].includes(variant) ? "var(--color-text-highlight)" :
                  "var(--color-icon)"
            }
            size="xs"
            className={S("button__loader")}
          />
      }
    </Linkish>
  );
});

export const IconButton = observer(({
  icon,
  size="md",
  onClick,
  variant="primary",
  ...props
}) => {
  return (
    <Button
      {...props}
      size={`icon-${size || "md"}`}
      variant="icon"
      onClick={onClick}
    >
      <ImageIcon icon={icon} className={S("button__icon", `button__icon--${variant}`)} />
    </Button>
  );
});

export const Copy = async (value) => {
  try {
    value = (value || "").toString();

    await navigator.clipboard.writeText(value);
  } catch(error) {
    console.error(error);

    const input = document.createElement("input");

    input.value = value;
    input.select();
    input.setSelectionRange(0, 99999);
    document.execCommand("copy");
  }
};

export const CopyButton = ({value, size="md", className="", ...props}) => {
  const [copied, setCopied] = useState(false);

  return (
    <IconButton
      onClick={event => {
        event.preventDefault();
        event.stopPropagation();

        if(copied) { return; }

        Copy(value);

        setCopied(true);
        setTimeout(() => setCopied(false), 600);
      }}
      icon={CopyIcon}
      title="Copy to Clipboard"
      size={size}
      className={JoinClassNames(S("copy-button", copied ? "copy-button--copied" : ""), className)}
      {...props}
    />
  );
};

export const CopyableField = ({
  children,
  value,
  alwaysVisible=true,
  smallIcon=true,
  copyChildren=false,
  className="",
  ...props
}) => {
  const [copied, setCopied] = useState(false);

  if(copyChildren) {
    value = children;
  }

  return (
    <div
      {...props}
      onClick={event => {
        event.preventDefault();
        event.stopPropagation();

        if(copied) { return; }

        Copy(value);

        setCopied(true);
        setTimeout(() => setCopied(false), 600);
      }}
      className={
        JoinClassNames(
          S(
            "copyable-field",
            copied ? "copyable-field--copied" : "",
            alwaysVisible ? "copyable-field--button-visible" : "",
          ),
          className
        )
      }
    >
      <span>{children}</span>
      <ImageIcon
        icon={CopyIcon}
        size="xs"
        className={S("copyable-field__icon", smallIcon ? "copyable-field__icon--small" : "")}
      />
    </div>
  );
};

export const LabelledField = ({
  label,
  value,
  children,
  copyValue,
  alignTop=false,
  hidden=false,
  className=""
}) => {
  if(hidden) { return null; }

  if(typeof label === "string" && label.length > 0) {
    label = label + ":";
  }

  let content = <div aria-label={label} title={value}>{ children || value }</div>;
  if(copyValue) {
    content = <CopyableField value={copyValue}>{ content }</CopyableField>;
  }

  return (
    <div
      className={
        JoinClassNames(
          S(
            "labelled-field",
            hidden ? "labelled-field--hidden" : "",
            alignTop ? "labelled-field--align-top" : ""
          ),
          className
        )
      }
    >
      <label htmlFor={label}>{ label }</label>
      <span>
        { content }
      </span>
    </div>
  );
};

export const PageHeader = observer(({header, subHeader}) => {
  if(!header && !subHeader) { return null; }

  return (
    <div className={S("page-header")}>
      <h3 className={S("page-header__header")}>
        { header }
      </h3>

      {
        !subHeader ? null :
          <h3 className={S("page-header__subheader")}>{subHeader}</h3>
      }
    </div>
  );
});

export const ToggleSection = observer(({label="Toggle", size="md", toggleOpen=false, indent=false, children, className=""}) => {
  const [opened, setOpened] = useState(toggleOpen);

  return (
    <div className={JoinClassNames(S("toggle-section"), className)}>
      <Button
        variant={opened ? "outline" : "outline-subtle"}
        onClick={() => setOpened(!opened)}
        size={size}
        className={S("toggle-section__button")}
      >
        {opened ? "Hide" : "Show"} {label}
      </Button>
      {
        !opened ? null :
          <div className={S("toggle-section__content", indent ? "indented" : "")}>
            {children}
          </div>
      }
    </div>
  );
});

export const PageLoader = observer(() => {
  return (
    <div className={S("page-loader")}>
      <Loader />
    </div>
  );
});

// Loading overlay
export const BlockLoader = observer(({loading, loaderSize="md", className="", children, ...props}) => {
  return (
    <div {...props} className={JoinClassNames(S("block-loader"), className)}>
      {children}
      {
        !loading ? null :
          <div className={S("block-loader__overlay")}>
            <Loader size={loaderSize} className={S("block-loader__loader")} />
          </div>
      }
    </div>
  );
});

export const TextInputList = observer(({itemLabel, value=[], onChange, placeholder, ...props}) => {
  return (
    <InputWrapper {...props}>
      <div className={S("text-input-list")}>
        <div className={S("text-input-list__inputs")}>
          {
            value.map((item, index) =>
              <div key={`input-${index}`} className={S("text-input-list__input")}>
                <TextInput
                  label=""
                  w="100%"
                  aria-label={`${itemLabel || ""} ${index + 1}`}
                  placeholder={placeholder}
                  value={value[index] || ""}
                  onChange={event => {
                    let newValue = [...value];
                    newValue[index] = event.target.value;
                    onChange(newValue);
                  }}
                />
                <IconButton
                  size="sm"
                  icon={MinusIcon}
                  title={`Remove ${itemLabel} ${index + 1}`}
                  onClick={() => onChange(value.filter((v, i) => i !== index))}
                />
              </div>
            )
          }
        </div>
        <IconButton
          icon={PlusIcon}
          size="sm"
          title={`Add ${itemLabel}`}
          onClick={() => onChange([...value, ""])}
        />
      </div>
    </InputWrapper>
  );
});
