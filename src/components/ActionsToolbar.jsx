import CommonStyles from "@/assets/stylesheets/modules/common.module.scss";

import ContentLookup from "@/components/ContentLookup";
import {objectStore} from "@/stores";
import {observer} from "mobx-react";
import {Button, IconButton, Linkish, PageHeader} from "@/components/Components";
import {CreateModuleClassMatcher} from "@/utils/Helpers";
import {Popover} from "@mantine/core";

import SelectIcon from "@/assets/icons/select.svg";
import {useState} from "react";

const S = CreateModuleClassMatcher(CommonStyles);

const ActionsToolbar = observer(({
  header,
  subheader,
  actions,
  iconActions,
  SaveDraft,
  showContentLookup=true
}) => {
  if(!actions) { actions = []; }

  let saveDraftButton;
  if(objectStore.writeTokens[objectStore.objectId]) {
    saveDraftButton = (
      <Button className={S("important-button")} onClick={() => SaveDraft()}>
        Save Draft
      </Button>
    );
  }

  const visibleActions = actions.filter(action => !action.hidden);

  const primaryActions = (
    visibleActions.slice(0, 2).map((action, index) => {
      const {key, type, path, onClick, label, variant, disabled, title} = action;

      return (
        <Button
          key={key || index}
          type={type}
          to={path}
          onClick={onClick}
          variant={variant}
          disabled={disabled}
          title={title}
        >
          {label}
        </Button>
      );
    })
  );

  const MoreOptionsDropdown = () => {
    const [opened, setOpened] = useState(false);

    if(visibleActions.length < 3) {
      return null;
    }

    return (
      <Popover
        width={200}
        opened={opened}
        onChange={setOpened}
        classNames={{dropdown: S("actions-toolbar__dropdown")}}
      >
        <Popover.Target>
          <Button onClick={() => setOpened(!opened)} rightIcon={SelectIcon} variant="outline-subtle">
            More Options
          </Button>
        </Popover.Target>
        <Popover.Dropdown>
          {
            visibleActions.slice(2).map((action, index) =>
              <>
                {
                  !action.dividerAbove ? null :
                    <div key={`divider-${index}`} className={S("actions-toolbar__divider")} />
                }
                <Linkish
                  key={`item-${index}`}
                  disabled={action.disabled}
                  to={action.path}
                  onClick={
                    !action.onClick ? null :
                      event => {
                        setOpened(false);
                        action.onClick(event);
                      }
                  }
                  className={S("actions-toolbar__item")}
                >
                  {action.label}
                </Linkish>
              </>
            )
          }
        </Popover.Dropdown>
      </Popover>
    );
  };

  const iconActionElements = !iconActions ? null :
    iconActions.map((action, index) => {
      const {className, icon, label, onClick, key, size, variant} = action;

      return (
        <IconButton
          className={className}
          icon={icon}
          label={label}
          onClick={onClick}
          key={key || index}
          size={size || "sm"}
          variant={variant || "light"}
        />
      );
    });

  return (
    <div className={S("actions-toolbar")}>
      <div className={S("actions-toolbar__left")}>
        <PageHeader header={header} subHeader={subheader} />
        { primaryActions }
        { MoreOptionsDropdown() }
        { saveDraftButton }
      </div>
      {
        (iconActionElements || showContentLookup) ?
          <div className={S("actions-toolbar__right")}>
            <ContentLookup />
            { iconActionElements }
          </div> : null
      }
    </div>
  );
});

export default ActionsToolbar;
