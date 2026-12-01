import React from "react";

import ComponentStyles from "@/assets/stylesheets/modules/components.module.scss";
import {CreateModuleClassMatcher} from "@/utils/Helpers";
import {Button} from "@/components/Components";
import {routeStore} from "@/stores";
import Path from "path";

const S = CreateModuleClassMatcher(ComponentStyles);

class ErrorBoundary extends React.Component {
  state = { hasError: false, key: 0 };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if(this.state.hasError) {
      return (
        <div className={S("error-boundary")}>
          <div className={S("error-boundary__message")}>Something went wrong</div>
          <div className={S("error-boundary__actions")}>
            <Button
              variant="outline"
              onClick={() => this.setState({ hasError: false, key: this.state.key + 1})}
              to={Path.dirname(routeStore.path)}
            >
              Go Back
            </Button>
            <Button
              onClick={() => this.setState({ hasError: false, key: this.state.key + 1})}
            >
              Retry
            </Button>
          </div>
        </div>
      );
    }

    return (
      <React.Fragment key={this.state.key}>
        {this.props.children}
      </React.Fragment>
    );
  }
}

export default ErrorBoundary;
