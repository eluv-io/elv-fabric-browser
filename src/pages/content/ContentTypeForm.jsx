/*
import React from "react";
import UrlJoin from "url-join";
import Path from "path";
import {BrowseWidget, Form, JsonInput, Maybe} from "elv-components-js";
import AsyncComponent from "@/components/AsyncComponent";
import {observer} from "mobx-react";
import ActionsToolbar from "@/components/ActionsToolbar";

import {typeStore} from "@/stores";

class ContentTypeForm extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      createForm: !typeStore.typeId,
      name: "",
      description: "",
      metadata: "",
      commitMessage: "",
      redirectPath: Path.dirname(this.props.match.url)
    };

    this.PageContent = this.PageContent.bind(this);
    this.HandleInputChange = this.HandleInputChange.bind(this);
    this.HandleBitcodeChange = this.HandleBitcodeChange.bind(this);
    this.HandleSubmit = this.HandleSubmit.bind(this);
  }

  HandleInputChange(event) {
    this.setState({
      [event.target.name]: event.target.value
    });
  }

  HandleBitcodeChange(event) {
    this.setState({
      bitcode: event.target.files[0]
    });
  }

  async HandleSubmit() {
    const Method = this.state.createForm ?
      typeStore.CreateContentType :
      typeStore.UpdateContentType;

    const typeId = await Method({
      typeId: typeStore.typeId,
      name: this.state.name,
      description: this.state.description,
      metadata: this.state.metadata,
      bitcode: this.state.bitcode,
      commitMessage: this.state.commitMessage
    });

    this.setState({
      typeId,
    });
  }

  BitcodeSelection() {
    return [
      <label key="bitcode-selection-label" htmlFor="bitcode">Bitcode</label>,
      <BrowseWidget
        key="bitcode-selection"
        name="bitcode"
        required={false}
        multiple={false}
        accept=".bc"
        onChange={this.HandleBitcodeChange}
      />
    ];
  }

  PageContent() {
    const legend = this.state.createForm ? "Create content type" : "Manage content type";

    const backPath = Path.dirname(this.props.match.url);
    const redirectPath = this.state.createForm ? UrlJoin(backPath, this.state.typeId || "") : backPath;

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
            }
          ]}
        />
        <div className="page-content">
          <Form
            legend={legend}
            redirectPath={redirectPath}
            cancelPath={backPath}
            OnSubmit={this.HandleSubmit}
            className="form-page"
          >
            <div className="form-content">
              <label htmlFor="name">Name</label>
              <input name="name" value={this.state.name} onChange={this.HandleInputChange} />

              { this.BitcodeSelection() }

              <label className="align-top" htmlFor="description">Description</label>
              <textarea name="description" value={this.state.description} onChange={this.HandleInputChange} />

              <label className="align-top" htmlFor="metadata">Metadata</label>
              <JsonInput
                name={"metadata"}
                value={this.state.metadata}
                onChange={this.HandleInputChange}
              />

              {
                Maybe(
                  !this.state.createForm,
                  <React.Fragment>
                    <label htmlFor="commitMessage">Commit Message</label>
                    <input name="commitMessage" value={this.state.commitMessage} onChange={this.HandleInputChange} />
                  </React.Fragment>
                )
              }
            </div>
          </Form>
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
              await typeStore.ContentType({
                typeId: typeStore.typeId
              });

              this.setState({
                name: typeStore.type.name,
                description: typeStore.type.description,
                metadata: JSON.stringify(typeStore.type.meta, null, 2)
              });
            }
          }
        }
        render={this.PageContent}
      />
    );
  }
}

export default observer(ContentTypeForm);


 */


import ContentObjectStyles from "@/assets/stylesheets/modules/content-object.module.scss";

import {observer} from "mobx-react";
import {useEffect, useState} from "react";
import {libraryStore, objectStore, typeStore} from "@/stores";
import Form from "@/components/Form";
import JSONEditField from "@/components/JSONEditField";
import {FileInput, TextInput} from "@mantine/core";
import UrlJoin from "url-join";
import {useLocation} from "wouter";
import {CreateModuleClassMatcher} from "@/utils/Helpers";

const S = CreateModuleClassMatcher(ContentObjectStyles);

const ContentTypeForm = observer(() => {
  const [, navigate] = useLocation();
  const [metadata, setMetadata] = useState(undefined);
  const [metadataValid, setMetadataValid] = useState(true);
  const [formData, setFormData] = useState({
    name: "New Content Type",
    commitMessage: "",
    bitcode: undefined
  });

  useEffect(() => {
    if(typeof metadata === "undefined") { return; }

    try {
      JSON.parse(metadata);
      setMetadataValid(true);
    } catch(error) {
      setMetadataValid(false);
    }
  }, [metadata]);

  useEffect(() => {
    if(!typeStore.typeId) {
      setMetadata("{}");
      return;
    }

    (async () => {
      await typeStore.ContentType({typeId: typeStore.typeId});

      setFormData({
        ...formData,
        name: typeStore.type.name,
      });

      setMetadata(JSON.stringify(typeStore.type.meta, null, 2));
    })();
  }, [libraryStore.libraryId, objectStore.objectId]);

  return (
    <Form
      legend={typeStore.typeId ? "Update Content Type" : "Create Content Type"}
      disabled={!metadataValid || !formData.name}
      showTopControls
      showBottomControls={false}
      loading={typeof metadata === "undefined"}
      cancelPath={
        typeStore.typeId ?
          UrlJoin("/content-types", typeStore.typeId) :
          UrlJoin("/content-types")
      }
      onSubmit={async () => {
        let typeId;
        if(typeStore.typeId) {
          typeId = await typeStore.UpdateContentType({
            typeId: typeStore.typeId,
            name: formData.name,
            commitMessage: formData.commitMessage,
            bitcode: formData.bitcode,
            metadata,
          });
        } else {
          typeId = await typeStore.CreateContentType({
            name: formData.name,
            bitcode: formData.bitcode,
            metadata
          });
        }

        navigate(UrlJoin("/content-types", typeId));
      }}
    >
      <TextInput
        label="Name"
        required
        placeholder="Object Name..."
        value={formData.name}
        onChange={event => setFormData({...formData, name: event.target.value})}
      />
      <FileInput
        label="Bitcode"
        placeholder="Select Bitcode..."
        accept=".bc"
        multiple={false}
        onChange={value => setFormData({...formData, bitcode: value})}
      />
      {
        !typeStore.typeId ? null :
          <TextInput
            label="Commit Message"
            placeholder="Commit Message..."
            value={formData.commitMessage}
            onChange={event => setFormData({...formData, commitMessage: event.target.value})}
          />
      }
      <JSONEditField
        label="Metadata"
        value={metadata}
        h={!typeStore.typeId ? 600 : 450}
        onChange={setMetadata}
      />
    </Form>
  );
});

export default ContentTypeForm;
