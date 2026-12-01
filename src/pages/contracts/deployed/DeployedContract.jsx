/*
import React from "react";
import UrlJoin from "url-join";
import Path from "path";
import {LabelledField} from "@/components/LabelledField";
import {ContractTypes} from "@/utils/Contracts";
import {Redirect} from "react-router";
import {PageHeader} from "@/components/Page";
import {Action, Confirm} from "elv-components-js";
import AsyncComponent from "@/components/AsyncComponent";
import {observer} from "mobx-react";
import DeployedContractMethodForm from "./DeployedContractMethodForm";
import JSONField from "@/components/JSONField";
import ToggleSection from "@/components/ToggleSection";
import ActionsToolbar from "@/components/ActionsToolbar";

import {contractStore} from "@/stores";

class DeployedContract extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      visibleMethods: {},
      method: "",
      removed: false
    };

    this.PageContent = this.PageContent.bind(this);
    this.HandleInputChange = this.HandleInputChange.bind(this);
  }

  HandleInputChange(event) {
    this.setState({
      [event.target.name]: event.target.value
    });
  }

  Actions = (backPath) => {
    return <ActionsToolbar
      showContentLookup={false}
      actions={[
        {
          label: "Back",
          type: "link",
          path: backPath,
          className: "secondary"
        },
        {
          label: "Transfer Funds",
          type: "link",
          path: UrlJoin(this.props.match.url, "funds")
        },
        {
          label: "Contract Events",
          type: "link",
          path: UrlJoin(this.props.match.url, "events")
        },
        // Allow removal (aka stop watching) deployed custom contract
        {
          label: "Remove Contract",
          type: "button",
          onClick: async() => {
            await Confirm({
              message: "Are you sure you want to stop watching this contract?",
              onConfirm: async () => {
                await contractStore.RemoveDeployedContract({
                  address: contractStore.contractAddress
                });

                this.setState({removed: true});
              }
            });
          },
          dividerAbove: true,
          className: "danger"
        }
      ]}
    />;
  }

  ToggleElement(methodName) {
    this.setState({
      visibleMethods: {
        ...this.state.visibleMethods,
        [methodName]: !this.state.visibleMethods[methodName]
      }
    });
  }

  ToggleButton(label, id) {
    const toggleVisible = () => this.ToggleElement(id);
    const visible = this.state.visibleMethods[id];
    const toggleButtonText = (visible ? "Hide " : "Show ") + label;

    return (
      <Action
        key={"toggle-" + label}
        className={visible ? "" : "secondary"}
        onClick={toggleVisible}>
        { toggleButtonText }
      </Action>
    );
  }

  AbiInfo() {
    if(!contractStore.contract.abi) { return null; }

    const abiDisplayInfo = this.state.visibleMethods["__abi"] ?
      <pre key="abi-content">{JSON.stringify(contractStore.contract.abi, null, 2)}</pre> : null;

    return [
      <LabelledField key="abi-label" label="ABI">
        { this.ToggleButton("ABI", "__abi") }
      </LabelledField>,
      abiDisplayInfo
    ];
  }

  PageContent() {
    let backPath = Path.dirname(this.props.match.url);
    // Some routes require going back one path, others two
    if([ContractTypes.contentSpace, ContractTypes.library, ContractTypes.unknown].includes(contractStore.contract.type)) {
      backPath = Path.dirname(backPath);
    } else if(contractStore.contract.type === ContractTypes.accessGroup && !this.props.accessGroup) {
      // TODO: this
      // Access group contract, but access group is unknown. Skip access group details page
      backPath = Path.dirname(backPath);
    }

    if(this.state.removed) {
      return <Redirect push to={backPath} />;
    }

    const balance =`φ${Math.round((contractStore.contract.balance || 0) * 1000) / 1000}`;

    return (
      <div className="page-container contracts-page-container">
        { this.Actions(backPath) }
        <PageHeader header={contractStore.contract.name} subHeader={contractStore.contract.description} />
        <div className="page-content-container">
          <div className="page-content">
            <div className="label-box">
              <h3>Contract Info</h3>
              <LabelledField label="Name">
                { contractStore.contract.name }
              </LabelledField>

              <LabelledField label="Description">
                { contractStore.contract.description }
              </LabelledField>

              <LabelledField label="Contract Address">
                { contractStore.contract.contractAddress }
              </LabelledField>

              <LabelledField label="Balance">
                { balance }
              </LabelledField>

              {
                contractStore.contract.authContext ?
                  (
                    <ToggleSection label="Auth Context">
                      <div className="indented">
                        <JSONField json={contractStore.contract.authContext} />
                      </div>
                    </ToggleSection>
                  ) : null
              }

              { this.AbiInfo() }
              <h3>Contract Methods</h3>
              <DeployedContractMethodForm contract={contractStore.contract} />
            </div>
          </div>
        </div>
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

export default observer(DeployedContract);


 */

import {observer} from "mobx-react";
import {useEffect, useState} from "react";
import {contractStore, routeStore} from "@/stores";
import ActionsToolbar from "@/components/ActionsToolbar";
import RefreshIcon from "@/assets/icons/refresh.svg";
import Path from "path";
import UrlJoin from "url-join";
import {ContractTypes} from "@/utils/Contracts";
import {Confirm} from "@/components/Confirm";
import {useLocation} from "wouter";
import {LabelledField, PageHeader, PageLoader, ToggleSection} from "@/components/Components";
import JSONField from "@/components/JSONField";
import DeployedContractMethodForm from "@/pages/contracts/deployed/DeployedContractMethodForm";
import {FormModal} from "@/components/Form";
import {NumberInput} from "@mantine/core";


const DeployedContractFundsForm = observer(({Close}) => {
  const [amount, setAmount] = useState(0);

  return (
    <FormModal
      modalProps={{
        opened: true,
        centered: true
      }}
      legend={`Add funds key to ${contractStore.contract.name}`}
      onSubmit={async () => {
        await contractStore.SendFunds({
          recipient: contractStore.contractAddress,
          ether: amount
        });
      }}
      disabled={!amount}
      Close={Close}
    >
      <NumberInput
        min={0}
        label="Funds"
        placeholder="Funds..."
        required
        autoComplete="off"
        value={amount}
        onChange={value => setAmount(value)}
      />
    </FormModal>
  );
});


const Actions = observer(({Reload}) => {
  //const [, navigate] = useLocation();
  const [showFundsModal, setShowFundsModal] = useState(false);

  return (
    <>
      <ActionsToolbar
        iconActions={[
          {
            icon: RefreshIcon,
            label: "Refresh",
            onClick: Reload
          }
        ]}
        actions={[
          {
            label: "Back",
            type: "link",
            path: Path.dirname(routeStore.path),
            variant: "secondary"
          },
          {
            label: "Transfer Funds",
            type: "link",
            onClick: () => setShowFundsModal(true)
          },
          {
            label: "Contract Events",
            type: "link",
            path: UrlJoin(routeStore.path, "events")
          },
          /*
          // Allow removal (aka stop watching) deployed custom contract
          {
            label: "Remove Contract",
            type: "button",
            onClick: async() => {
              await Confirm({
                title: "Stop watching contract",
                message: "Are you sure you want to stop watching this contract?",
                onConfirm: async () => {
                  await contractStore.RemoveDeployedContract({
                    address: contractStore.contractAddress
                  });

                  navigate(backPath);
                }
              });
            },
            dividerAbove: true,
          }

           */
        ]}
      />
      {
        !showFundsModal ? null :
          <DeployedContractFundsForm
            Close={success => {
              setShowFundsModal(false);

              if(success) {
                Reload();
              }
            }}
          />
      }
    </>
  );
});

const DeployedContractPage = observer(() => {
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(1);

  useEffect(() => {
    setLoading(true);
    contractStore.DeployedContractInfo()
      .finally(() => setTimeout(() => setLoading(false), 500));
  }, [contractStore.contractAddress, reloadKey]);

  if(loading || !contractStore.contract) {
    return <PageLoader />;
  }

  return (
    <div className="page-container">
      <Actions Reload={() => setReloadKey(reloadKey + 1)} />
      <PageHeader
        header={contractStore.contract.name}
        subHeader={contractStore.contract.description}
      />
      <div>
        <LabelledField label="Name">
          { contractStore.contract.name }
        </LabelledField>

        <LabelledField label="Description">
          { contractStore.contract.description }
        </LabelledField>

        <LabelledField label="Contract Address" copyValue={contractStore.contract.contractAddress}>
          { contractStore.contract.contractAddress }
        </LabelledField>

        <LabelledField label="Balance">
          { `φ${Math.round((contractStore.contract.balance || 0) * 1000) / 1000}` }
        </LabelledField>

        <br />
        {
          contractStore.contract.authContext ?
            (
              <ToggleSection label="Auth Context">
                <div className="indented">
                  <JSONField rawOnly json={contractStore.contract.authContext} />
                </div>
              </ToggleSection>
            ) : null
        }
        {
          !contractStore.contract?.abi ? null :
            <ToggleSection label="ABI Info">
              <JSONField rawOnly json={contractStore.contract.abi} />
            </ToggleSection>
        }
        <DeployedContractMethodForm contract={contractStore.contract} />
      </div>
    </div>
  );
});

export default DeployedContractPage;
