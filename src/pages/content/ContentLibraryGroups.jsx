/*
import React from "react";
import AsyncComponent from "@/components/AsyncComponent";
import {observer} from "mobx-react";

import {libraryStore} from "@/stores";
import {groupStore} from "@/stores";
import {Modal} from "@mantine/core";

class ContentLibraryGroupForm extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      groupAddress: "",
      selectedPermission: ""
    };

    this.PageContent = this.PageContent.bind(this);
    this.HandleGroupChange = this.HandleGroupChange.bind(this);
    this.HandleSubmit = this.HandleSubmit.bind(this);
  }

  HandleGroupChange(event) {
    const permissions = libraryStore.library.groupPermissions[event.target.value] || {};

    this.setState({
      groupAddress: event.target.value,
      selectedPermission: (
        permissions.manage ? "MANAGE" : permissions.contributor ? "CONTRIBUTE" : permissions.accessor ? "VIEW" : ""
      )
    });
  }

  async HandleSubmit() {
    await libraryStore.UpdateContentLibraryGroup({
      libraryId: libraryStore.libraryId,
      groupAddress: this.state.groupAddress,
      accessor: this.state.selectedPermission === "VIEW",
      manage: this.state.selectedPermission === "MANAGE",
      contributor: this.state.selectedPermission === "CONTRIBUTE"
    });

    await this.props.LoadGroups();
  }

  Groups() {
    let options = Object.values(groupStore.accessGroups).map(group =>
      <option key={`group-${group.address}`} value={group.address}>{ group.name }</option>
    );

    options = (
      [
        ...options,
        <option key="group-address-other" value="">{"<other>"}</option>
      ]
    );

    return (
      <React.Fragment>
        <label htmlFor="groupAddress">Access Group</label>
        <select name="groupAddress" onChange={this.HandleGroupChange}>
          { options }
        </select>

        <label htmlFor="groupAddress">Address</label>
        <input
          name="groupAddress"
          value={this.state.groupAddress}
          disabled={Object.keys(groupStore.accessGroups).includes(this.state.groupAddress)}
          onChange={event => this.setState({groupAddress: event.target.value})}
        />
      </React.Fragment>
    );
  }

  PageContent() {
    return (
      <Modal
        opened
        closable={true}
        onClose={this.props.CloseModal}
      >
        <AsyncComponent
          Load={
            async () => {
              const initialGroupAddress = Object.keys(groupStore.accessGroups)[0];

              if(initialGroupAddress) {
                this.HandleGroupChange({target: {value: initialGroupAddress}});
              }
            }
          }
          render={() => (
            <form
              legend={`Manage access group permissions for '${libraryStore.library.name || libraryStore.libraryId}'`}
              OnCancel={this.props.CloseModal}
              OnComplete={this.props.CloseModal}
              OnSubmit={this.HandleSubmit}
              className="small-form"
            >
              <div className="form-content">
                { this.Groups() }
              </div>

              <div className="radio-item">
                <input
                  type="radio"
                  id="view"
                  checked={this.state.selectedPermission === "VIEW"}
                  value={this.state.selectedPermission === "VIEW"}
                  onChange={() => this.setState({selectedPermission: "VIEW"})}
                />
                <div className="radio-label">
                  <label htmlFor="view">View</label>
                  <div className="radio-helper-text">
                    List content objects in the library. View library metadata.
                  </div>
                </div>
              </div>

              <div className="radio-item">
                <input
                  type="radio"
                  id="contribute"
                  checked={this.state.selectedPermission === "CONTRIBUTE"}
                  value={this.state.selectedPermission === "CONTRIBUTE"}
                  onChange={() => this.setState({selectedPermission: "CONTRIBUTE"})}
                />
                <div className="radio-label">
                  <label htmlFor="contribute">Contribute</label>
                  <div className="radio-helper-text">
                    List and create new content objects in the library. View library metadata.
                  </div>
                </div>
              </div>

              <div className="radio-item">
                <input
                  type="radio"
                  id="manage"
                  checked={this.state.selectedPermission === "MANAGE"}
                  value={this.state.selectedPermission === "MANAGE"}
                  onChange={() => this.setState({selectedPermission: "MANAGE"})}
                />
                <div className="radio-label">
                  <label htmlFor="manage">Manage</label>
                  <div className="radio-helper-text">
                    List, create and delete content objects in the library. Edit library metadata.
                  </div>
                </div>
              </div>
            </form>
          )}
        />
      </Modal>
    );
  }

  render() {
    return this.PageContent();
  }
}

export default observer(ContentLibraryGroupForm);


 */

/*
import React from "react";
import {Action, AsyncComponent, Confirm, IconButton, Tabs} from "elv-components-js";
import Listing from "@/components/Listing";
import {observer} from "mobx-react";
import PropTypes from "prop-types";

import ContentObjectGroupForm from "./ContentObjectGroupForm";
import RemoveIcon from "@/assets/icons/close.svg";

import {objectStore} from "@/stores";
import {groupStore} from "@/stores";

class ContentObjectGroups extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      view: "access",
      showGroupForm: false,
      filterOptions: {
        params: {
          page: 1,
          perPage: 10,
          filter: ""
        }
      },
      pageVersion: 0,
      loaded: false
    };
  }

  FilterGroups(filterOptions) {
    const page = filterOptions.params.page;
    const perPage = filterOptions.params.perPage;

    const groupsObject = (currentPage === "contentObject" ? (objectStore.objectGroupPermissions || {}) : groupStore.accessGroup.groupPermissions || {});
    let groups = Object
      .values(groupsObject)
      .filter(group => group.permissions.includes(this.state.view))
      .sort((a, b) => (a.name || "zz").toLowerCase() > (b.name || "zz").toLowerCase() ? 1 : -1)
      .slice((page - 1) * perPage, page * perPage);

    if(filterOptions.params.filter) {
      groups = groups.filter(group => group.name.toLowerCase()
        .includes(filterOptions.params.filter.toLowerCase()));
    }

    return groups;
  }

  async RemoveAccessGroupPermission({groupAddress}) {
    let itemText;
    if(this.props.currentPage === "accessGroup") {
      itemText = "group";
    } else if(objectStore.object.isContentType) {
      itemText = "content type";
    } else {
      itemText = "object";
    }

    await Confirm({
      message: `Are you sure you want to remove this group's permissions on this ${itemText}?`,
      onConfirm: async () => {
        await objectStore.RemoveContentObjectGroupPermission({
          objectId: objectStore.objectId,
          groupAddress,
          permission: this.state.view
        });
      }
    });

    if(this.state.listingRef) {
      this.state.listingRef.Load();
    }

    this.setState({pageVersion: this.state.pageVersion + 1});
  }

  AccessGroups() {
    const editCondition = currentPage === "contentObject" ? objectStore.object.canEdit : groupStore.accessGroup.isManager;
    const groupsInfo = this.FilterGroups(this.state.filterOptions).map(group => {
      return {
        id: group.address,
        sortKey: (group.name || "zz").toLowerCase(),
        title: group.name || group.address,
        description: group.description,
        status: editCondition ? (
          <div className="listing-action-icon">
            <IconButton
              icon={RemoveIcon}
              label="Remove Access Group"
              onClick={async () => {
                await this.RemoveAccessGroupPermission({groupAddress: group.address});
                this.props.RefreshCallback();
              }}
            >
              Remove
            </IconButton>
          </div>
        ) : ""
      };
    });

    return groupsInfo.sort((a, b) => a.sortKey.toLowerCase() > b.sortKey.toLowerCase() ? 1 : -1);
  }

  render() {
    const GroupCount = () => {
      return Object
        .values(currentPage === "contentObject" ? (objectStore.objectGroupPermissions || {}) : groupStore.accessGroup.groupPermissions || {})
        .filter(group => group.permissions.includes(this.state.view))
        .length;
    };

    let groupPermissionsButton;
    if(this.props.showGroupPermissionsButton) {
      groupPermissionsButton = (
        <div>
          <Action onClick={() => this.setState({showGroupForm: true})}>
            Manage Group Permissions
          </Action>
        </div>
      );
    }

    const options = [
      ["View", "access"],
      ["Manage", "manage"]
    ];

    if(this.props.currentPage !== "accessGroup") {
      options.unshift(
        ["See", "see"]
      );
    }

    return (
      <AsyncComponent
        Load={async () => {
          if(this.props.currentPage !== "accessGroup") {
            await groupStore.ListAccessGroups({
              params: {},
              publicOnly: true
            });
          }
        }}
        render={() => (
          <React.Fragment>
            {
              this.state.loaded &&
                <>
                  { groupPermissionsButton }
                  <Tabs
                    options={options}
                    className="secondary"
                    selected={this.state.view}
                    onChange={(value) => this.setState({view: value})}
                  />
                </>
            }
            <Listing
              ref={ref => {
                if(!this.state.listingRef) {
                  this.setState({listingRef: ref});
                }
              }}
              key={`object-access-group-listing-${this.state.view}-${this.state.pageVersion}`}
              className="compact"
              pageId="ObjectAccessGroups"
              noIcon={true}
              noLink={true}
              paginate={true}
              count={GroupCount()}
              LoadContent={async (filterOptions) => {
                await this.props.LoadGroupPermissions();
                this.setState({filterOptions, loaded: true});
              }}
              RenderContent={() => this.AccessGroups()}
            />
            {
              this.state.showGroupForm ?
                <ContentObjectGroupForm
                  LoadGroupPermissions={this.props.LoadGroupPermissions}
                  currentPage={this.props.currentPage}
                  CloseModal={() => this.setState({showGroupForm: false, pageVersion: this.state.pageVersion + 1})}/> :
                null
            }
          </React.Fragment>
        )}
      />
    );
  }
}

ContentObjectGroups.propTypes = {
  currentPage: PropTypes.string.isRequired
};

export default observer(ContentObjectGroups);


 */

import {observer} from "mobx-react";
import {useEffect, useState} from "react";
import {groupStore, libraryStore} from "@/stores";
import {Radio, Select, Tabs, TextInput} from "@mantine/core";
import {CreateModuleClassMatcher, EqualAddress, FormatAddress, ValidAddress} from "@/utils/Helpers";
import {BlockLoader, Button, CopyableField, IconButton, Linkish} from "@/components/Components";
import DataTable from "@/components/DataTable";
import ImageIcon from "@/components/ImageIcon";
import {FormModal} from "@/components/Form";
import {useDebouncedValue} from "@mantine/hooks";
import {Confirm} from "@/components/Confirm";
import UrlJoin from "url-join";

import GroupIcon from "@/assets/icons/groups.svg";
import RemoveIcon from "@/assets/icons/trash.svg";
import ManageIcon from "@/assets/icons/edit.svg";

const S = CreateModuleClassMatcher();

const AddGroupForm = observer(({initialSelection, Reload, Close}) => {
  const groups = Object.values(groupStore.accessGroups)
    .sort((a, b) =>(a?.name || "").toLowerCase() < (b?.name || "").toLowerCase() ? -1 : 1)
    .filter(group => group.address !== groupStore.contractAddress)
    .map(group => ({label: group.name || group.address, value: group.address}));

  const [formData, setFormData] = useState({
    selectedAddress: (
      groups.find(g => EqualAddress(initialSelection, g.value)) || groups[0]
    )?.value || "",
    address: "",
    accessor: false,
    contributor: false,
    manage: false
  });

  const [permissionsLoaded, setPermissionsLoaded] = useState(false);
  const [addressValid, setAddressValid] = useState(true);
  const [debouncedAddress] = useDebouncedValue(formData.address, 500);

  useEffect(() => {
    const address = FormatAddress(formData.selectedAddress || formData.address);
    const valid = !address || ValidAddress(address);

    if(!address || !valid) {
      setFormData({
        ...formData,
        accessor: false,
        contributor: false,
        manage: false
      });

      return;
    }

    setPermissionsLoaded(false);

    libraryStore.ContentLibraryGroupPermissions({libraryId: libraryStore.libraryId})
      .then(() => {
        const permissions = libraryStore.library?.groupPermissions?.[address] || {};

        setFormData({
          ...formData,
          accessor: !!permissions.accessor,
          contributor: !!permissions.contributor,
          manage: !!permissions.manage
        });
      })
      .finally(() => setTimeout(() => setPermissionsLoaded(true), 500));
  }, [debouncedAddress, formData.selectedAddress]);

  return (
    <FormModal
      modalProps={{
        opened: true,
        centered: true
      }}
      legend={`Add group to ${libraryStore.library.name}`}
      onSubmit={async () => {
        await libraryStore.UpdateContentLibraryGroup({
          libraryId: libraryStore.libraryId,
          groupAddress: formData.selectedAddress || formData.address,
          accessor: formData.accessor,
          contributor: formData.contributor,
          manage: formData.manage
        });

        Reload();
      }}
      validationError={
        addressValid ? null :
          "Invalid Address"
      }
      Close={Close}
    >
      <Select
        allowDeselect={false}
        searchable
        clearable
        defaultValue=""
        label="Access Group"
        placeholder="Other"
        openOnFocus={false}
        value={formData.selectedAddress}
        onChange={value => setFormData({...formData, selectedAddress: value})}
        data={groups}
      />
      {
        formData.selectedAddress ? null :
          <TextInput
            label="Address"
            placeholder="Address..."
            required
            autoComplete="off"
            onBlur={() => {
              const address = FormatAddress(formData.address);

              const valid = !address || ValidAddress(address);

              if(valid) {
                setFormData({...formData, address});
                setAddressValid(true);
              } else {
                setAddressValid(false);
              }
            }}
            value={formData.address}
            onChange={event => setFormData({...formData, address: event.target.value})}
          />
      }
      <div className={S("form-title")}>
        Permissions
      </div>
      <BlockLoader loading={!permissionsLoaded} loaderSize="sm" className={S("stack")}>
        <Radio
          label="View"
          description="List content objects in the library. View library metadata."
          checked={formData.accessor}
          onChange={() => setFormData({...formData, accessor: true, manage: false, contributor: false})}
        />
        <Radio
          label="Contribute"
          description="List and create new content objects in the library. View library metadata."
          checked={formData.contributor}
          onChange={() => setFormData({...formData, contributor: true, manage: false, accessor: false})}
        />
        <Radio
          label="Manage"
          description="List, create and delete content objects in the library. Edit library metadata."
          checked={formData.manage}
          onChange={() => setFormData({...formData, manage: true, contributor: false, accessor: false})}
        />
      </BlockLoader>
    </FormModal>
  );
});

const ContentLibraryGroups = observer(() => {
  const [tab, setTab] = useState("accessor");
  const [reloadKey, setReloadKey] = useState(1);
  const [data, setData] = useState({records: [], total: 0});
  const [showAddGroupForm, setShowAddGroupForm] = useState(false);

  useEffect(() => {
    groupStore.ListAccessGroups({params: {}, publicOnly: true});
  }, [libraryStore.libraryId]);

  const Load = async params => {
    await libraryStore.ContentLibraryUserPermissions({libraryId: libraryStore.libraryId});
    await libraryStore.ContentLibraryGroupPermissions({libraryId: libraryStore.libraryId});

    await new Promise(resolve => setTimeout(resolve, 500));

    let groups = Object.keys((libraryStore.library.groupPermissions || {}))
      .filter(groupAddress => !!libraryStore.library.groupPermissions[groupAddress][tab])
      .map(groupAddress => groupStore.accessGroups[groupAddress] || {name: groupAddress, address: groupAddress})
      .filter(group =>
        !params.filter ||
        (group.name || "").toLowerCase().includes(params.filter.toLowerCase()) ||
        (group.address || "").toLowerCase().includes(params.filter.toLowerCase())
      )
      .sort((a, b) =>(a?.name || "").toLowerCase() < (b?.name || "").toLowerCase() ? -1 : 1);

    if(params.sortDirection === "desc") {
      groups = groups.reverse();
    }

    console.log(groups);

    setData({
      records: groups,
      total: groups.length
    });
  };

  return (
    <>
      <div style={{marginBottom: 20}} className={S("inline-apart")}>
        <Tabs
          color="var(--color-button-secondary)"
          variant="pills"
          autoContrast
          value={tab}
          onChange={setTab}
        >
          <Tabs.List>
            <Tabs.Tab value="accessor">View</Tabs.Tab>
            <Tabs.Tab value="contributor">Contribute</Tabs.Tab>
            <Tabs.Tab value="manage">Manage</Tabs.Tab>
          </Tabs.List>
        </Tabs>
      </div>
      <DataTable
        key={`groups-${tab}-${reloadKey}`}
        totalRecords={data.total}
        records={data.records}
        Load={Load}
        rightActions={
          <>
            <Button onClick={() => setShowAddGroupForm(true)}>
              Manage Group Permissions
            </Button>
          </>
        }
        columns={[
          {
            accessor: "name",
            sortable: true,
            render: record => (
              <Linkish
                to={UrlJoin("~/access-groups", record.address)}
                className={S("table-item")}
              >
                <div className={S("table-item__icon")}><ImageIcon icon={GroupIcon}/></div>
                <div className={S("table-item__text")}>
                  <div className={S("table-item__text-primary")}>
                    {record.name}
                  </div>
                  <CopyableField value={record.address} className={S("table-item__text-secondary")}>
                    {record.address}
                  </CopyableField>
                </div>
              </Linkish>
            )
          },
          {
            accessor: "actions",
            title: "",
            hidden: !libraryStore.library.isManager,
            width: 100,
            render: record =>
              <div className={S("table-item", "table-item--actions")}>
                <IconButton
                  icon={ManageIcon}
                  size="sm"
                  title={`Manage permissions for '${record.name}'`}
                  onClick={() => setShowAddGroupForm(record.address)}
                />
                <IconButton
                  icon={RemoveIcon}
                  size="sm"
                  title={`Remove ${tab} permissions for '${record.name}'`}
                  onClick={async () => await Confirm({
                    title: "Remove Access Group Permission",
                    message: "Are you sure you want to remove this permission?",
                    onConfirm: async () => {
                      await libraryStore.RemoveContentLibraryGroupPermission({
                        libraryId: libraryStore.libraryId,
                        groupAddress: record.address,
                        type: tab
                      });

                      setReloadKey(reloadKey + 1);
                    }
                  })}
                />
              </div>
          }
        ]}
      />
      {
        !showAddGroupForm ? null :
          <AddGroupForm
            initialSelection={showAddGroupForm}
            Reload={() => setReloadKey(reloadKey + 1)}
            Close={() => setShowAddGroupForm(false)}
          />
      }
    </>
  );
});

export default ContentLibraryGroups;
