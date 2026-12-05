import MantineStyles from "@/assets/stylesheets/modules/mantine.module.scss";

import {Checkbox, createTheme, Modal, Radio, RingProgress, Tabs, Tooltip} from "@mantine/core";

const theme = createTheme({
  fontFamily: "Inter, \"Helvetica Neue\", helvetica, sans-serif",
  fontFamilyMonospace: "Monaco, Courier, monospace",
  components: {
    Checkbox: Checkbox.extend({
      classNames: {
        root: MantineStyles.radio,
        input: MantineStyles.radio__radio,
        label: MantineStyles.radio__label
      }
    }),
    Radio: Radio.extend({
      classNames: {
        root: MantineStyles.radio,
        radio: MantineStyles.radio__radio,
        label: MantineStyles.radio__label
      }
    }),
    Modal: Modal.extend({
      classNames: {
        inner: MantineStyles.modal__inner,
        title: MantineStyles.modal__title
      }
    }),
    RingProgress: RingProgress.extend({
      classNames: {
        root: MantineStyles["ring-progress"]
      }
    }),
    Tooltip: Tooltip.extend({
      classNames: {
        tooltip: MantineStyles.tooltip
      }
    }),
    Tabs: Tabs.extend({
      classNames: {
        tab: MantineStyles.tabs__tab
      }
    })
  }
});

export default theme;
