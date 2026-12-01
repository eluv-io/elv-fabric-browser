import React from "react";
import Path from "path";
import Events from "@/components/Events";
import {observer} from "mobx-react";
import ActionsToolbar from "@/components/ActionsToolbar";

import {contractStore, routeStore} from "@/stores";
import AsyncComponent from "@/components/AsyncComponent";
import {PageHeader} from "@/components/Components";

class DeployedContractEventsPage extends React.Component {
  constructor(props) {
    super(props);

    this.PageContent = this.PageContent.bind(this);
  }

  PageContent() {
    return (
      <div className="page-container page-container--no-padding">
        <ActionsToolbar
          showContentLookup={false}
          actions={[
            {
              label: "Back",
              type: "link",
              path: Path.dirname(routeStore.path),
              variant: "secondary"
            }
          ]}
        />
        <PageHeader
          header={contractStore.contract.name}
          subHeader={contractStore.contract.description}
        />

        <Events
          contractAddress={contractStore.contractAddress}
          abi={contractStore.contract.abi}
        />
      </div>
    );
  }

  render() {
    return (
      <AsyncComponent
        Load={
          async () => {
            await contractStore.DeployedContractInfo();
          }
        }
        render={this.PageContent}
      />
    );
  }
}

export default observer(DeployedContractEventsPage);
