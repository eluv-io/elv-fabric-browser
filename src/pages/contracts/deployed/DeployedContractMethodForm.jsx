import ContractStyles from "@/assets/stylesheets/modules/contract.module.scss";

import React from "react";
import {Bytes32ToUtf8, CreateModuleClassMatcher} from "@/utils/Helpers";
import EventLogs from "@/components/EventLogs";
import {observer} from "mobx-react";
import {toJS} from "mobx";
import {ContractTypes} from "@/utils/Contracts";

import {contractStore} from "@/stores";
import Form from "@/components/Form";
import {Checkbox, NumberInput, Select, TextInput, Title} from "@mantine/core";
import {LabelledField} from "@/components/Components";

const S = CreateModuleClassMatcher(ContractStyles);

class DeployedContractMethodForm extends React.Component {
  constructor(props) {
    super(props);

    const contractMethods = Array.isArray(props.contract.abi) ?
      props.contract.abi.filter(element => element.type === "function").map(element => toJS(element)) : [];

    this.state = {
      contractMethods: contractMethods
    };

    this.SetMethodInterface = this.SetMethodInterface.bind(this);
    this.HandleSubmit = this.HandleSubmit.bind(this);
    this.HandleMethodChange = this.HandleMethodChange.bind(this);
    this.HandleInputChange = this.HandleInputChange.bind(this);
    this.HandleComplete = this.HandleComplete.bind(this);
  }

  SetMethodInterface(methodName) {
    let methodInterface = this.state.contractMethods.find(method => method.name === methodName);

    if(!methodInterface) { return; }

    let inputState = {
      "__funds": 0
    };
    methodInterface.inputs = methodInterface.inputs.map((input, index) => {
      // Give arguments a default name if they don't have one;
      if(!input.name) { input.name =  "Argument " + index; }
      inputState[input.name] = "";
      return input;
    });

    // Ensure state is initialized so react doesn't complain about uncontrolled inputs
    this.setState({
      methodInterface,
      inputs: inputState
    });
  }

  HandleMethodChange(value) {
    this.setState({
      method: value,
      methodResults: undefined,
      transactionResults: undefined
    });

    this.SetMethodInterface(value);
  }

  HandleInputChange(event) {
    const value = event.target.type === "checkbox" ? event.target.checked : event.target.value;
    this.setState({
      inputs: {
        ...this.state.inputs,
        [event.target.name]: value
      }
    });
  }

  async HandleSubmit() {
    if(!this.state.method) { return; }

    // Determine funds and remove from inputs, if present
    let inputs = { ...this.state.inputs };

    const funds = inputs.__funds || 0;
    delete inputs.__funds;

    const methodArgs = Object.values(inputs);

    // Only specify ABI for unknown contracts
    const abi = [ContractTypes.customObject, ContractTypes.unknown]
      .includes(contractStore.contract.type) ?
      contractStore.contract.abi :
      undefined;

    let results = await contractStore.CallContractMethod({
      contractAddress: contractStore.contractAddress,
      abi,
      methodName: this.state.method,
      methodArgs,
      value: funds
    });

    if(this.state.methodInterface.constant) {
      // Constant method called - format output with names from interface (if available)
      const outputInterface = this.state.methodInterface.outputs;

      if(!Array.isArray(results)) {
        results = [results];
      }

      const displayResults = results.map((result, index) => {
        if(result._hex) {
          result = `${parseInt(result._hex, 16)} (${result._hex})`;
        } else if(outputInterface[index].type === "bytes32") {
          result = Bytes32ToUtf8(result);
        } else {
          result = result.toString();
        }

        return [outputInterface[index].name || `Output ${index}`, result];
      });

      this.setState({
        methodResults: displayResults,
        transactionResults: undefined
      });
    } else {
      // Transaction - display event info
      if(!Array.isArray(results)) { results = [results]; }

      this.setState({
        methodResults: undefined,
        transactionResults: results
      });
    }
  }

  HandleComplete() {

  }

  ContractMethodSelection() {
    // Collect and sort methods
    const constantMethods = this.state.contractMethods
      .filter(element => element.constant)
      .map(m => m.name)
      .filter((x, i, a) => a.indexOf(x) === i)
      .sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);

    const transactionMethods = this.state.contractMethods
      .filter(element => !element.constant)
      .map(m => m.name)
      .filter((x, i, a) => a.indexOf(x) === i)
      .sort((a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1);

    return (
      <Select
        label="Method"
        value={this.state.method}
        searchable
        clearable
        onChange={value => this.HandleMethodChange(value)}
        placeholder="Select a Method"
        data={
          [
            {
              group: "Constants",
              items: constantMethods
            },
            {
              group: "Transactions",
              items: transactionMethods
            }
          ]

        }
      />
    );
  }

  ContractMethodForm() {
    let formInputs;

    if(this.state.methodInterface) {
      formInputs = this.state.methodInterface.inputs.map(input => {
        const type = input.type;

        if(type === "bool") {
          return (
            <Checkbox
              mt="md"
              key={"contract-method-input-" + input.name}
              label={input.name}
              name={input.name}
              checked={!!this.state.inputs[input.name]}
              onChange={this.HandleInputChange}
            />
          );
        } else {
          return (
            <TextInput
              mt="md"
              key={"contract-method-input-" + input.name}
              label={input.name}
              name={input.name}
              value={this.state.inputs[input.name]}
              placeholder={type}
              maxLength={256}
              onChange={this.HandleInputChange}
            />
          );
        }
      });
    }

    return (
      <div className="form-content">
        {this.ContractMethodSelection()}
        {
          !this.state.methodInterface?.payable ? null :
            <NumberInput
              label="Funds"
              key="contract-method-funds"
              step={0.0000000001}
              mt="md"
              name="__funds"
              value={this.state.inputs["__funds"]}
              onChange={this.HandleInputChange}
            />
        }
        { formInputs }
      </div>
    );
  }

  MethodResults() {
    if(this.state.methodResults) {
      let methodResults = Array.isArray(this.state.methodResults) ?
        this.state.methodResults :
        [ this.state.methodResults ];

      const results = methodResults.map(result => {
        return (
          <LabelledField key={"result-" + result[0]} label={result[0]}>
            {result[1]}
          </LabelledField>
        );
      });

      return (
        <>
          <Title order={5} mt="md" mb="xs">Result</Title>
          { results }
        </>
      );
    } else if(this.state.transactionResults) {
      return (
        <>
          <h3>Result: </h3>
          <EventLogs events={[this.state.transactionResults]} />
        </>
      );
    }
  }

  render() {
    return (
      <div className={S("method-form")}>
        <Form
          disabled={!this.state.method}
          key={this.state.method}
          legend="Call Contract Method"
          onSubmit={async () => await this.HandleSubmit()}
        >
          { this.ContractMethodForm() }
        </Form>
        { this.MethodResults() }
      </div>
    );
  }
}

export default observer(DeployedContractMethodForm);
