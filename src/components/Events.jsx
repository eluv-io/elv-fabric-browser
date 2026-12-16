import ContractStyles from "@/assets/stylesheets/modules/contract.module.scss";

import React from "react";
import EventLogs from "@/components/EventLogs";
import {observer} from "mobx-react";
import {eventsStore} from "@/stores";
import {Button, IconButton} from "@/components/Components";
import {CreateModuleClassMatcher, onEnterPressed} from "@/utils/Helpers";
import ImageIcon from "@/components/ImageIcon";
import {NumberInput, TextInput} from "@mantine/core";

import WatchIcon from "@/assets/icons/eye.svg";
import StopWatchingIcon from "@/assets/icons/eye-off.svg";
import SearchIcon from "@/assets/icons/search.svg";
import XIcon from "@/assets/icons/x.svg";

const S = CreateModuleClassMatcher(ContractStyles);

class Events extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      // Separate visible input from actual filter for debouncing
      filterInput: "",
      filter: "",
      filtering: false,

      fromBlock: 0,
      toBlock: 0,
      scrollToBottom: false,
      watchEvents: false,
      watcher: undefined,
      loading: false
    };

    this.Reset = this.Reset.bind(this);
    this.HandleInputChange = this.HandleInputChange.bind(this);
    this.HandleFilterChange = this.HandleFilterChange.bind(this);
    this.LoadMoreEvents = this.LoadMoreEvents.bind(this);
    this.ToggleWatch = this.ToggleWatch.bind(this);
  }

  componentDidMount() {
    this.Request();
  }

  componentWillUnmount() {
    this.CancelWatch();

    // Clear logs to free up memory
    if(this.props.contractAddress) {
      eventsStore.ClearContractEvents({contractAddress: this.props.contractAddress});
    } else {
      eventsStore.ClearEvents();
    }
  }

  HandleInputChange(event) {
    this.setState({
      [event.target.name]: parseInt(event.target.value)
    });
  }

  // Debounce filter input
  HandleFilterChange(event) {
    const value = event.target.value;

    if(this.state.filterTimeout) {
      clearTimeout(this.state.filterTimeout);
    }

    this.setState({
      filterInput: value,
      filtering: true,
      filterTimeout: setTimeout(
        () => {
          this.CancelWatch();

          this.setState({
            filter: value,
            filtering: false
          });
        }, 500
      ),
      scrollToBottom: false
    });
  }

  Watch() {
    this.setState({
      watchEvents: true,
      watcher: setTimeout(async () => {
        this.setState({
          scrollToBottom: false
        }, async () => await this.Request({
          cancelWatch: false,
          fromBlock: this.state.fromBlock
        }));

        this.Watch();
      }, 3000)
    });
  }

  CancelWatch() {
    clearTimeout(this.state.watcher);

    this.setState({
      watchEvents: false
    });
  }

  ToggleWatch() {
    if(this.state.watchEvents) {
      this.CancelWatch();
    } else {
      this.Watch();
    }
  }

  Reset() {
    this.setState({
      filter: "",
      filterInput: ""
    }, () => this.Request({clear: true}));
  }

  async Request({fromBlock, toBlock, updateFrom=true, updateTo=true, cancelWatch=true, clear=false}={}) {
    if(cancelWatch) {
      this.CancelWatch();
    }

    const latestBlock = await eventsStore.BlockNumber();

    if(!toBlock || toBlock > latestBlock) {
      toBlock = latestBlock;
    }

    if(fromBlock === undefined || fromBlock < 0) {
      if(this.props.contractAddress) {
        fromBlock = Math.max(1, toBlock - 1000);
      } else {
        fromBlock = Math.max(1, toBlock - 10);
      }
    }

    if(toBlock < fromBlock) {
      fromBlock = toBlock;
    }

    this.setState({
      loading: true
    });

    if(this.props.contractAddress) {
      // Contract events
      await eventsStore.ContractEvents({
        contractAddress: this.props.contractAddress,
        abi: this.props.abi,
        fromBlock,
        toBlock,
        clear
      });
    } else {
      // All events
      await eventsStore.Events({
        fromBlock,
        toBlock,
        clear
      });
    }

    this.setState({
      fromBlock: updateFrom ? fromBlock : this.state.fromBlock,
      toBlock: updateTo ? toBlock : this.state.toBlock,
      loading: false
    });
  }

  async LoadMoreEvents() {
    const range = this.props.contractAddress ? 1000 : 50;
    await this.Request({
      fromBlock: Math.max(1, this.state.fromBlock - range),
      toBlock: this.state.toBlock
    });

    this.setState({scrollToBottom: true});
  }

  LoadMoreEventsButton() {
    if(this.state.fromBlock <= 1) { return null; }

    return (
      <Button size="sm" onClick={this.LoadMoreEvents}>
        Load More Events
      </Button>
    );
  }

  FilterControls() {
    const watchIcon = this.state.watchEvents ? StopWatchingIcon : WatchIcon;
    const watchIconLabel = this.state.watchEvents ? "Stop Watching Events" : "Watch Events";
    const watchIconClassname = this.state.watchEvents ? S("watch-icon", "watch-icon--watching") : S("watch-icon");
    const Request = () => this.Request({toBlock: this.state.toBlock, fromBlock: this.state.fromBlock, clear: true});

    return (
      <div className={S("event-controls")}>
        <TextInput
          aria-label="Filter"
          w={400}
          value={this.state.filterInput}
          placeholder="Filter..."
          onChange={this.HandleFilterChange}
          onKeyDown={onEnterPressed(Request)}
          leftSection={<ImageIcon icon={SearchIcon} className={S("input-icon")}/>}
          rightSection={
            !this.state.filterInput ? null :
              <IconButton
                size="sm"
                icon={XIcon}
                onClick={() => {
                  this.setState({
                    filterInput: "",
                    filter: ""
                  });
                }}
              />
          }
        />
        <div className={S("event-controls__spacer")} />
        <NumberInput
          label="From"
          name="fromBlock"
          allowDecimal={false}
          value={this.state.fromBlock}
          min={0}
          max={this.state.toBlock}
          w={150}
          placeholder="From Block Number..."
          onChange={value => this.setState({fromBlock: parseInt(value)})}
          onKeyDown={onEnterPressed(Request)}
          classNames={{input: S("event-controls__block-input")}}
        />
        <NumberInput
          label="To"
          name="toBlock"
          allowDecimal={false}
          value={this.state.toBlock}
          min={this.state.fromBlock}
          w={150}
          placeholder="To Block Number..."
          onChange={value => this.setState({toBlock: parseInt(value)})}
          onKeyDown={onEnterPressed(Request)}
          classNames={{input: S("event-controls__block-input")}}
        />

        <Button onClick={Request}>
          Update
        </Button>
        <Button variant="secondary" onClick={this.Reset}>
          Reset
        </Button>

        <IconButton
          icon={watchIcon}
          label={watchIconLabel}
          title={watchIconLabel}
          className={watchIconClassname}
          onClick={this.ToggleWatch}
        />
      </div>
    );
  }

  render() {
    const events = this.props.contractAddress ?
      (eventsStore.contractEvents[this.props.contractAddress] || []) :
      eventsStore.events;

    return (
      <div className={S("events")}>
        { this.FilterControls()}

        <EventLogs
          events={events}
          filter={this.state.filter}
          scrollToBottom={this.state.scrollToBottom}
        />

        <div className={S("events__load")}>
          { this.LoadMoreEventsButton() }
        </div>
      </div>
    );
  }
}

export default observer(Events);
