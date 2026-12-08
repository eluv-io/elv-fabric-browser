/*
import React from "react";
import UrlJoin from "url-join";
import Path from "path";
import {Form, IconButton} from "elv-components-js";
import {observer} from "mobx-react";
import AsyncComponent from "@/components/AsyncComponent";
import JsonTextArea from "elv-components-js/src/components/JsonInput";
import {toJS} from "mobx";
import {groupStore} from "@/stores";
import Fabric from "@/client/Fabric";

import AddIcon from "@/assets/icons/plus-square.svg";
import RemoveIcon from "@/assets/icons/minus-square.svg";
import ActionsToolbar from "@/components/ActionsToolbar";


class AccessGroupForm extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      createForm: !props.groupStore.contractAddress,
      name: "",
      description: "",
      isOauthGroup: false,
      oauthIssuer: "",
      oauthAud: "",
      oauthGroups: [],
      trustAuthorityId: "",
      modifyMetadata: false,
      metadata: ""
    };

    this.PageContent = this.PageContent.bind(this);
    this.HandleInputChange = this.HandleInputChange.bind(this);
    this.HandleSubmit = this.HandleSubmit.bind(this);
  }

  HandleInputChange(event) {
    this.setState({
      [event.target.name]: event.target.value
    });
  }

  async HandleSubmit() {
    const contractAddress = await groupStore.SaveAccessGroup({
      address: groupStore.contractAddress,
      name: this.state.name,
      description: this.state.description,
      metadata: this.state.metadata,
      oauthEnabled: this.state.isOauthGroup,
      oauthIssuer: this.state.oauthIssuer,
      oauthAud: this.state.oauthAud,
      oauthGroups: this.state.oauthGroups,
      trustAuthorityId: this.state.trustAuthorityId
    });

    this.setState({
      contractAddress,
    });
  }

  OAuthGroups() {
    const onChange = (event, i) => {
      let groups = this.state.oauthGroups;
      groups[i] = event.target.value;
      this.setState({oauthGroups: groups});
    };

    return (
      <React.Fragment>
        <label>OAuth Groups</label>

        { this.state.oauthGroups.map((groupName, i) => (
          <React.Fragment key={`oauthGroup-${i}`}>
            <span className="flex">
              <input className="flex-grow" value={groupName} onChange={event => onChange(event, i)} />
              <IconButton
                icon={RemoveIcon}
                className="oauth-group-icon"
                title="Remove Group"
                onClick={() => {
                  let groups = this.state.oauthGroups;
                  groups = groups.filter((_, k) => i !== k);
                  this.setState({oauthGroups: groups});
                }}
              />
            </span>
            <label />
          </React.Fragment>
        ))}

        <IconButton
          icon={AddIcon}
          className="oauth-group-icon"
          title="Add Group"
          onClick={() => {
            let groups = this.state.oauthGroups;
            groups.push("");
            this.setState({oauthGroups: groups});
          }}
        />

      </React.Fragment>
    );
  }

  OauthInfo() {
    if(!this.state.isOauthGroup) {
      return null;
    }

    return (
      <React.Fragment>
        <label htmlFor="trustAuthorityId">Trust Authority Id</label>
        <input name="trustAuthorityId" value={this.state.trustAuthorityId} onChange={this.HandleInputChange} />

        <label htmlFor="oauthIssuer">OAuth Issuer</label>
        <input name="oauthIssuer" value={this.state.oauthIssuer} onChange={this.HandleInputChange} />

        <label htmlFor="oauthAud">OAuth AUD</label>
        <input name="oauthAud" value={this.state.oauthAud} onChange={this.HandleInputChange} />

        { this.OAuthGroups() }
      </React.Fragment>
    );
  }

  Metadata() {
    if(!this.state.modifyMetadata) {
      return null;
    }

    return (
      <React.Fragment>
        <label htmlFor="metadata" className="align-top">Metadata</label>
        <JsonTextArea name="metadata" value={this.state.metadata} onChange={this.HandleInputChange} />
      </React.Fragment>
    );
  }

  PageContent() {
    const backPath = Path.dirname(this.props.match.url);
    const redirectPath = this.state.createForm ? UrlJoin(backPath, this.state.contractAddress || "") : backPath;

    return (
      <div className="page-container">
        <ActionsToolbar
          showContentLookup={false}
          actions={[
            {
              label: "Back",
              type: "link",
              path: Path.dirname(this.props.match.url),
              className: "secondary"
            },
          ]}
        />
        <div className="page-content-container">
          <div className="page-content">
            <Form
              legend={this.state.createForm ? "Create Access Group" : "Manage Access Group"}
              redirectPath={redirectPath}
              cancelPath={backPath}
              OnSubmit={this.HandleSubmit}
              className="form-page"
            >
              <div className="form-content">
                <label htmlFor="name">Name</label>
                <input name="name" value={this.state.name} onChange={this.HandleInputChange} />

                <label htmlFor="description" className="align-top">Description</label>
                <textarea name="description" value={this.state.description} onChange={this.HandleInputChange} />

                <label htmlFor="modifyMetadata">Edit Metadata</label>
                <input
                  name="modifyMetadata"
                  type="checkbox"
                  checked={this.state.modifyMetadata}
                  onChange={() => this.setState({modifyMetadata: !this.state.modifyMetadata})}
                />

                { this.Metadata() }

                <label htmlFor="isOauthGroup">Link with OAuth</label>
                <input
                  name="isOauthGroup"
                  type="checkbox"
                  checked={!!this.state.isOauthGroup}
                  onChange={() => this.setState({isOauthGroup: !this.state.isOauthGroup})}
                />

                { this.OauthInfo() }
              </div>
            </Form>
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
            if(!this.state.createForm) {
              await groupStore.AccessGroup({
                contractAddress: groupStore.contractAddress
              });

              const group = groupStore.accessGroup;
              const oauthGroups = (group.oauthInfo && group.oauthInfo.claims && toJS(group.oauthInfo.claims.groups)) || [];


              this.setState({
                name: group.name,
                metadata: JSON.stringify(toJS(group.metadata), null, 2),
                description: group.description,
                isOauthGroup: group.oauthInfo && group.oauthInfo.oauthEnabled,
                oauthIssuer: group.oauthInfo && group.oauthInfo.issuer || "",
                oauthAud: group.oauthInfo && group.oauthInfo.claims && group.oauthInfo.claims.aud || "",
                oauthGroups: Array.isArray(oauthGroups) ? oauthGroups : [oauthGroups],
                trustAuthorityId: group.oauthInfo && group.oauthInfo.trustAuthorityId || ""
              });
            }

            if(!this.state.trustAuthorityId) {
              this.setState({
                trustAuthorityId: await Fabric.DefaultKMSId()
              });
            }
          }
        }
        render={this.PageContent}
      />
    );
  }
}

export default observer(AccessGroupForm);


 */

import {observer} from "mobx-react";
import {useEffect, useState} from "react";
import {groupStore, libraryStore} from "@/stores";
import Form from "@/components/Form";
import JSONEditField from "@/components/JSONEditField";
import {Checkbox, TextInput} from "@mantine/core";
import UrlJoin from "url-join";
import {useLocation} from "wouter";
import Fabric from "@/client/Fabric";
import {TextInputList} from "@/components/Components";

const AccessGroupForm = observer(() => {
  const [, navigate] = useLocation();
  const [metadata, setMetadata] = useState(undefined);
  const [metadataValid, setMetadataValid] = useState(true);

  const [formData, setFormData] = useState({
    name: "New Access Group",
    isOauthGroup: false,
    trustAuthorityId: "",
    oauthIssuer: "",
    oauthAud: "",
    oauthGroups: []
  });

  useEffect(() => {
    (async () => {
      const kmsId = await Fabric.DefaultKMSId();

      if(!groupStore.groupAddress) {
        await groupStore.AccessGroup({
          contractAddress: groupStore.contractAddress
        });

        const group = groupStore.accessGroup;
        const oauthGroups = (group.oauthInfo && group.oauthInfo.claims && toJS(group.oauthInfo.claims.groups)) || [];

        setFormData({
          ...formData,
          name: group.name,
          isOauthGroup: group.oauthInfo && group.oauthInfo.oauthEnabled,
          oauthIssuer: group.oauthInfo && group.oauthInfo.issuer || "",
          oauthAud: group.oauthInfo && group.oauthInfo.claims && group.oauthInfo.claims.aud || "",
          oauthGroups: Array.isArray(oauthGroups) ? oauthGroups : [oauthGroups],
          trustAuthorityId: group.oauthInfo && group.oauthInfo.trustAuthorityId || kmsId
        });

        setMetadata(JSON.stringify(group.metadata, null, 2));
      } else {
        setFormData({
          ...formData,
          trustAuthorityId: kmsId
        });

        setMetadata("{}");
      }
    })();
  }, [groupStore.groupAddress]);

  useEffect(() => {
    if(typeof metadata === "undefined") { return; }

    try {
      JSON.parse(metadata);
      setMetadataValid(true);
    } catch(error) {
      setMetadataValid(false);
    }
  }, [metadata]);

  return (
    <Form
      legend={groupStore.groupAddress ? "Update Access Group" : "Create Access Group"}
      disabled={!metadataValid || !formData.name}
      showTopControls
      showBottomControls={false}
      loading={typeof metadata === "undefined"}
      cancelPath={
        groupStore.groupAddress ?
          UrlJoin("/access-groups", groupStore.groupAddress) :
          "/access-groups"
      }
      onSubmit={async () => {
        const groupAddress = await groupStore.SaveAccessGroup({
          address: groupStore.contractAddress,
          name: formData.name,
          metadata,
          oauthEnabled: formData.isOauthGroup,
          oauthIssuer: formData.oauthIssuer,
          oauthAud: formData.oauthAud,
          oauthGroups: formData.oauthGroups,
          trustAuthorityId: formData.trustAuthorityId
        });

        navigate(UrlJoin("/access-groups", groupAddress));
      }}
    >
      <TextInput
        label="Name"
        required
        placeholder="Access Group Name..."
        value={formData.name}
        onChange={event => setFormData({...formData, name: event.target.value})}
      />
      <Checkbox
        label="Link with OAuth"
        value={formData.isOauthGroup}
        onChange={() => setFormData({...formData, isOauthGroup: !formData.isOauthGroup})}
      />
      {
        !formData.isOauthGroup ? null :
          <>
            <TextInput
              label="Trust Authority Id"
              placeholder="Trust Authority Id..."
              value={formData.trustAuthorityId}
              onChange={event => setFormData({...formData, trustAuthorityId: event.target.value})}
            />
            <TextInput
              label="OAuth Issuer"
              placeholder="OAuth Issuer..."
              value={formData.oauthIssuer}
              onChange={event => setFormData({...formData, oauthIssuer: event.target.value})}
            />
            <TextInput
              label="OAuth AUD"
              placeholder="OAuth AUD..."
              value={formData.oauthAud}
              onChange={event => setFormData({...formData, oauthAud: event.target.value})}
            />
            <TextInputList
              label="OAuth Groups"
              itemLabel="OAuth Group"
              placeholder="OAuth Group..."
              value={formData.oauthGroups}
              onChange={groups => setFormData({...formData, oauthGroups: groups})}
            />
          </>
      }
      <JSONEditField
        label="Metadata"
        value={metadata}
        h={libraryStore.libraryId ? 600 : 450}
        onChange={setMetadata}
      />
    </Form>
  );
});

export default AccessGroupForm;
