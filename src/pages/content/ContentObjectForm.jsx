/*
import React from "react";
import UrlJoin from "url-join";
import Path from "path";
import {BrowseWidget, Form, JsonInput, LoadingElement, Tabs} from "elv-components-js";
import {observer} from "mobx-react";
import AsyncComponent from "@/components/AsyncComponent";
import {Redirect} from "react-router";
import {toJS} from "mobx";
import Fabric from "@/client/Fabric";
import AppFrame from "@/components/AppFrame";
import ActionsToolbar from "@/components/ActionsToolbar";
import SearchConfiguration from "@/pages/content/SearchConfiguration";

import {libraryStore} from "@/stores";
import {objectStore} from "@/stores";
import {typeStore} from "@/stores";

class ContentObjectForm extends React.Component {
  constructor(props) {
    super(props);

    this.state = {
      pageVersion: 0,
      createForm: !props.objectStore.objectId,
      name: "",
      description: "",
      publicMetadata: "{}",
      privateMetadata: "{}",
      type: "",
      types: {},
      imageSelection: "",
      objectId: "",
      commitMessage: "",
      manageView: "app",
      showIndexerTab: false
    };

    this.PageContent = this.PageContent.bind(this);
    this.HandleInputChange = this.HandleInputChange.bind(this);
    this.HandleImageChange = this.HandleImageChange.bind(this);
    this.HandleSubmit = this.HandleSubmit.bind(this);
  }

  HandleInputChange(event) {
    this.setState({
      [event.target.name]: event.target.value
    });
  }

  HandleImageChange(event) {
    if(event.target.files) {
      this.setState({
        imageSelection: event.target.files[0]
      });
    }
  }

  async HandleSubmit() {
    const objectId = await objectStore.UpdateContentObject({
      libraryId: libraryStore.libraryId,
      objectId: objectStore.objectId,
      type: this.state.type,
      name: this.state.name,
      description: this.state.description,
      publicMetadata: this.state.publicMetadata,
      privateMetadata: this.state.privateMetadata,
      image: this.state.imageSelection,
      commitMessage: this.state.commitMessage
    });

    this.setState({
      objectId
    });
  }

  Image() {
    return [
      <label key="image-selection-label" htmlFor="imageSelection" className="align-top">Image</label>,
      <BrowseWidget
        key="image-selection"
        name="image"
        required={false}
        multiple={false}
        accept="image/*"
        preview={true}
        onChange={this.HandleImageChange}
      />
    ];
  }

  Types() {
    const currentType = objectStore.object && objectStore.object.typeInfo && objectStore.object.typeInfo.hash;

    if(currentType && !this.state.types[currentType]) {
      const currentTypeId = Fabric.utils.DecodeVersionHash(currentType).objectId;
      const latestType = Object.values(this.state.types).find(({id}) => id === currentTypeId);

      if(latestType) {
        const latestTypeInfo = { ...this.state.types[latestType.hash] };
        latestTypeInfo.name = `${latestTypeInfo.name || latestTypeInfo.hash} (latest)`;
        this.state.types[latestType.hash] = latestTypeInfo;
      }

      this.state.types[currentType] = {
        id: currentTypeId,
        hash: currentType,
        name: `${objectStore.object.typeInfo.name || currentType} (current)`
      };
    }

    const options = Object.values(this.state.types)
      .sort((a, b) => (a.name || `zzz${a.hash}`).toLowerCase() < (b.name || `zzz${b.hash}`).toLowerCase() ? -1 : 1)
      .map(({name, hash}) => <option key={`type-${hash}`} value={hash}>{ name || hash }</option>);

    return (
      <React.Fragment>
        <label htmlFor="type">Type</label>
        <LoadingElement loading={!typeStore.typesLoaded}>
          <select name="type" value={this.state.type} onChange={this.HandleInputChange}>
            { options }
          </select>
        </LoadingElement>
      </React.Fragment>
    );
  }

  FormContent(legend, redirectPath, backPath) {
    return (
      <Form
        legend={legend}
        redirectPath={redirectPath}
        cancelPath={backPath}
        OnSubmit={this.HandleSubmit}
        className="form-page"
      >
        <div className="form-content">
          <label htmlFor="name">Name</label>
          <input name="name" value={this.state.name} required={true} onChange={this.HandleInputChange} disabled={this.state.isContentSpaceLibrary} />

          { this.Types() }

          { this.Image() }

          <label className="align-top" htmlFor="description">Description</label>
          <textarea name="description" value={this.state.description} onChange={this.HandleInputChange} />

          <label className="align-top" htmlFor="publicMetadata">Public Metadata</label>
          <JsonInput
            name="publicMetadata"
            value={this.state.publicMetadata}
            onChange={this.HandleInputChange}
          />

          <label className="align-top" htmlFor="privateMetadata">Private Metadata</label>
          <JsonInput
            name="privateMetadata"
            value={this.state.privateMetadata}
            onChange={this.HandleInputChange}
          />

          <label htmlFor="commitMessage">Commit Message</label>
          <textarea name="commitMessage" value={this.state.commitMessage} onChange={this.HandleInputChange} />
        </div>
      </Form>
    );
  }

  AppFormSelection() {
    if(this.state.createForm || !this.state.manageAppUrl || this.state.fullScreen) { return null; }
    const options = [["App", "app"], ["Form", "form"]];
    if(this.state.showIndexerTab) {
      options.push(["Search", "index"]);
    }

    return (
      <Tabs
        className="object-form-tabs"
        selected={this.state.manageView}
        onChange={(value) => {
          this.setState({manageView: value});
        }}
        options={options}
      />
    );
  }

  AppFrame() {
    const queryParams = {
      contentSpaceId: Fabric.contentSpaceId,
      libraryId: objectStore.libraryId,
      objectId: objectStore.objectId,
      versionHash: objectStore.object.hash,
      type: objectStore.object.type,
      action: "manage"
    };

    return (
      <AppFrame
        appUrl={this.state.manageAppUrl}
        queryParams={queryParams}
        onComplete={() => this.setState({completed: true})}
        onCancel={() => this.setState({completed: true})}
        Reload={() => this.setState({pageVersion: this.state.pageVersion + 1})}
        className="form-frame"
      />
    );
  }

  PageContent() {
    const legend = this.state.createForm ? "Create content" : `Manage ${this.state.name || "content"}`;

    let redirectPath = Path.dirname(this.props.match.url);
    if(this.state.createForm) {
      redirectPath = UrlJoin(Path.dirname(this.props.match.url), this.state.objectId);
    }
    const cancelPath = Path.dirname(this.props.match.url);

    if(this.state.completed) {
      return <Redirect push to={redirectPath} />;
    }

    let content;
    if(this.state.manageAppUrl && this.state.manageView === "app") {
      content = this.AppFrame(legend);
    } else if(this.state.manageView === "index") {
      content = <SearchConfiguration />;
    } else {
      content = this.FormContent(legend, redirectPath, cancelPath);
    }

    return (
      <div className="page-container">
        <ActionsToolbar
          showContentLookup={false}
          actions={[
            {
              label: "Back",
              type: "link",
              hidden: this.state.fullScreen,
              path: Path.dirname(this.props.match.url),
              className: "secondary"
            }
          ]}
        />
        <div className="page-content-container form-page">
          <div className={`page-content ${this.state.manageView === "app" ? "no-padding" : ""}`}>
            { this.AppFormSelection() }
            { content }
          </div>
        </div>
      </div>
    );
  }

  render() {
    return (
      <AsyncComponent
        key={`content-object-form-${this.state.pageVersion}`}
        Load={
          async () => {
            let loadTasks = [];

            // Don't wait for types
            const LoadTypes = async () => {
              await typeStore.ContentTypes();

              // Wait for library load to complete
              let waited = 0;
              while(!libraryStore.library) {
                if(waited > 5000) { return; }

                await new Promise(resolve => setTimeout(resolve, 250));
                waited += 250;
              }

              let allowedTypes = {};
              Object.values(libraryStore.library.types).forEach(type => allowedTypes[type.hash] = type);

              let initialType = "";
              let types = {};
              if(Object.keys(allowedTypes).length > 0) {
                // Allowed types specified on library - limit options to that list
                initialType = Object.values(allowedTypes)
                  .sort((a, b) => (a.name || `zzz${a.hash}`).toLowerCase() < (b.name || `zzz${b.hash}`).toLowerCase() ? -1 : 1)[0].hash;
                types = allowedTypes;
              } else {
                // No allowed types specified on library - all types allowed
                Object.values(typeStore.allTypes).forEach(type => types[type.hash] = type);
                types[""] = { name: "<None>", hash: "" };
              }

              this.setState({type: this.state.type || initialType, types: { ...toJS(types) }});
            };

            LoadTypes();

            loadTasks.push(
              async () => await libraryStore.ContentLibrary({
                libraryId: objectStore.libraryId
              })
            );

            if(objectStore.objectId) {
              loadTasks.push(
                async () => await objectStore.ContentObject({
                  libraryId: objectStore.libraryId,
                  objectId: objectStore.objectId
                })
              );
            }

            await Promise.all(loadTasks.map(async task => await task()));

            if(objectStore.objectId) {
              const object = objectStore.object;
              const meta = {...toJS(object.meta)};
              const publicMetadata = JSON.stringify(meta.public || {}, null, 2);
              delete meta.public;
              const privateMetadata = JSON.stringify(meta, null, 2);

              this.setState({
                showIndexerTab: !!(
                  object &&
                  object.typeInfo &&
                  object.typeInfo.latestType &&
                  object.typeInfo.latestType.meta &&
                  object.typeInfo.latestType.meta.public &&
                  object.typeInfo.latestType.meta.public.title_configuration &&
                  object.typeInfo.latestType.meta.public.title_configuration.show_indexer_settings
                )
              });

              const manageAppUrl = object.manageAppUrl || (object.typeInfo || {}).manageAppUrl;
              this.setState({
                type: (object.typeInfo || {}).hash || "",
                name: object.name || "",
                description: object.description || "",
                publicMetadata,
                privateMetadata,
                manageAppUrl,
                manageView: manageAppUrl ? "app" : "form"
              });
            }
          }
        }
        render={this.PageContent}
      />
    );
  }
}

export default observer(ContentObjectForm);


 */

import ContentObjectStyles from "@/assets/stylesheets/modules/content-object.module.scss";

import {observer} from "mobx-react";
import {useEffect, useState} from "react";
import {libraryStore, objectStore, typeStore} from "@/stores";
import Form from "@/components/Form";
import JSONEditField from "@/components/JSONEditField";
import {Select, Tabs, TextInput} from "@mantine/core";
import UrlJoin from "url-join";
import {useLocation} from "wouter";
import Fabric from "@/client/Fabric";
import AppFrame from "@/components/AppFrame";
import {CreateModuleClassMatcher} from "@/utils/Helpers";
import {PageLoader} from "@/components/Components";

const S = CreateModuleClassMatcher(ContentObjectStyles);

const App = observer(({manageAppUrl}) => {
  const [, navigate] = useLocation();
  const [reloadKey, setReloadKey] = useState(0);

  const queryParams = {
    contentSpaceId: Fabric.contentSpaceId,
    libraryId: objectStore.libraryId,
    objectId: objectStore.objectId,
    versionHash: objectStore.object.hash,
    type: objectStore.object.type,
    action: "manage"
  };

  return (
    <AppFrame
      key={`app-frame-${reloadKey}`}
      appUrl={manageAppUrl}
      queryParams={queryParams}
      onComplete={() => navigate(UrlJoin("/content", libraryStore.libraryId, objectStore.objectId))}
      onCancel={() => navigate(UrlJoin("/content", libraryStore.libraryId, objectStore.objectId))}
      Reload={() => setReloadKey(reloadKey + 1)}
      className={S("app-frame", "app-frame--manage")}
    />
  );
});

const ContentObjectForm = observer(({metadata, setMetadata, formData, setFormData}) => {
  const [, navigate] = useLocation();
  const [metadataValid, setMetadataValid] = useState(true);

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
      legend={
        <>
          <span>
            {`${libraryStore.library.name || libraryStore.libraryId}`}
          </span>
          <span>&nbsp;/&nbsp;</span>
          <b>
            {objectStore.objectId ? "Update Content Object" : "Create Content Object"}
          </b>
        </>
      }
      disabled={!metadataValid || !formData.name}
      showTopControls
      showBottomControls={false}
      loading={typeof metadata === "undefined"}
      cancelPath={
        objectStore.objectId ?
          UrlJoin("/content", libraryStore.libraryId, objectStore.objectId) :
          UrlJoin("/content", libraryStore.libraryId)
      }
      onSubmit={async () => {
        const objectId = await objectStore.UpdateContentObject({
          libraryId: libraryStore.libraryId,
          objectId: objectStore.objectId,
          name: formData.name,
          commitMessage: formData.commitMessage,
          type: formData.contentTypeId,
          metadata,
        });

        navigate(UrlJoin("/content", libraryStore.libraryId, objectId));
      }}
    >
      <TextInput
        label="Name"
        required
        placeholder="Object Name..."
        value={formData.name}
        onChange={event => setFormData({...formData, name: event.target.value})}
      />
      {
        objectStore.objectId && !objectStore.object.isNormalObject ? null :
          <Select
            searchable
            clearable
            label="Content Type"
            placeholder="Content Type..."
            value={formData.contentTypeId}
            onChange={contentTypeId => setFormData({...formData, contentTypeId})}
            loading={!typeStore.typesLoaded}
            data={
              typeStore.allTypes.map(type => ({
                label: type.name || type.id,
                value: type.id
              }))
            }
          />
      }
      {
        !objectStore.objectId ? null :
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
        h={!objectStore.objectId ? 600 : 450}
        onChange={setMetadata}
      />
    </Form>
  );
});

const ContentObjectFormPage = observer(() => {
  const [tab, setTab] = useState("app");
  const [metadata, setMetadata] = useState(undefined);

  const [formData, setFormData] = useState({
    name: "New Object",
    contentTypeId: "",
    commitMessage: ""
  });

  useEffect(() => {
    if(!libraryStore.libraryId) { return; }

    (async () => {
      typeStore.ContentTypes();

      if(objectStore.objectId) {
        await libraryStore.ContentLibrary({libraryId: libraryStore.libraryId});
        await objectStore.ContentObject({
          libraryId: libraryStore.libraryId,
          objectId: objectStore.objectId
        });

        const object = objectStore.objects[objectStore.objectId] || {};

        setMetadata(JSON.stringify(object.meta, null, 2));
        setFormData({
          ...formData,
          name: object.name,
          contentTypeId: object.typeInfo?.id || ""
        });
      } else {
        await libraryStore.ContentLibrary({libraryId: libraryStore.libraryId});
        setMetadata("{}");
      }
    })();
  }, [libraryStore.libraryId, objectStore.objectId]);

  if(!libraryStore.libraryId || (objectStore.objectId && !objectStore.objects[objectStore.objectId])) {
    return <PageLoader />;
  }

  const manageAppUrl = !objectStore.objectId ? undefined :
    (objectStore.object.manageAppUrl || (objectStore.object?.typeInfo || {}).manageAppUrl);

  let content;
  if(!manageAppUrl || tab === "form") {
    content = (
      <ContentObjectForm
        metadata={metadata}
        setMetadata={setMetadata}
        formData={formData}
        setFormData={setFormData}
      />
    );
  } else {
    content = (
      <App manageAppUrl={manageAppUrl} />
    );
  }

  if(!manageAppUrl) {
    return content;
  }

  return (
    <>
      <Tabs my="md" value={tab} onChange={setTab}>
        <Tabs.List>
          <Tabs.Tab value="app">App</Tabs.Tab>
          <Tabs.Tab value="form">Form</Tabs.Tab>
        </Tabs.List>
      </Tabs>
      {content}
    </>
  );
});

export default ContentObjectFormPage;
