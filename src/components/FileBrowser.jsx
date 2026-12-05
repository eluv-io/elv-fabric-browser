import FileBrowserStyles from "@/assets/stylesheets/modules/file-browser.module.scss";

import {useState} from "react";
import {observer} from "mobx-react";
import {CreateModuleClassMatcher, onEnterPressed} from "@/utils/Helpers";
import {objectStore} from "@/stores";
import ImageIcon from "@/components/ImageIcon";
import UrlJoin from "url-join";
import Path from "path";

import PictureIcon from "@/assets/icons/image.svg";
import EncryptedPictureIcon from "@/assets/icons/encrypted-image.svg";
import DownloadIcon from "@/assets/icons/download.svg";
import LinkIcon from "@/assets/icons/link.svg";
import DeleteIcon from "@/assets/icons/trash.svg";
import FileIcon from "@/assets/icons/file.svg";
import EncryptedFileIcon from "@/assets/icons/encrypted-file.svg";
import ReferenceFileIcon from "@/assets/icons/external-link.svg";
import FolderIcon from "@/assets/icons/directory.svg";
import BackIcon from "@/assets/icons/directory_back.svg";
import {Button, Copy, IconButton, Linkish} from "@/components/Components";
import DataTable from "@/components/DataTable";
import PrettyBytes from "pretty-bytes";
import {Confirm} from "@/components/Confirm";
import {TextInput, Tooltip} from "@mantine/core";
import {FormModal} from "@/components/Form";
import FileUploadModal from "@/components/FileUploadModal";

const S = CreateModuleClassMatcher(FileBrowserStyles);

const IsImage = (name) => {
  const mimeTypes = objectStore.object.meta["mime-types"] || {};
  const extension = name.split(".").pop();
  const mimeType = mimeTypes[extension] || "";
  return mimeType.startsWith("image") ||
    ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(extension);
};

const DirectoryContents = ({
  path,
  sortBy="name",
  sortDirection="asc",
  filter="",
  page=1,
  perPage=10
}) => {
  let files = objectStore.object.meta.files || {};

  if(path !== ".") {
    path
      .replace("./", "")
      .split("/")
      .forEach(directory => files = files[directory]);
  }

  let items = Object.keys(files || {})
    .filter(name => name !== ".")
    .filter(name => !filter || name.toLowerCase().includes(filter))
    .map(name => {
      const info = files[name]["."];
      const isDirectory = info.type === "directory";
      const isEncrypted = info.encryption && info.encryption.scheme === "cgck";
      const isReference = !!info.reference;
      const isImage = IsImage(name);

      return {
        name,
        fullPath: UrlJoin(path, name),
        isDirectory,
        isEncrypted,
        isReference,
        isImage,
        type: isDirectory ? "directory" :
          isReference ? "reference" :
            isImage ? (isEncrypted ?"encrypted-image" : "image") :
              isEncrypted ? "encrypted-file" : "file",
        size: isDirectory ? Object.keys(files[name]).length - 1 : files[name]["."].size,
        info: files[name]["."],
        content: isDirectory ? files[name] : undefined
      };
    })
    .sort((a, b) => {
      const nameComparison = a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1;

      if(sortBy === "type") {
        return a.type === b.type ? nameComparison :
          a.type < b.type ? -1 : 1;
      }

      if(sortBy === "size") {
        if(a.isDirectory && !b.isDirectory) {
          console.log(-1)
          return -1;
        } else if(b.isDirectory && !a.isDirectory) {
          console.log(1);
          return 1;
        }

        return a.size === b.size ? nameComparison :
          a.size < b.size ? -1 : 1;
      }

      return nameComparison;
    });

  if(sortDirection === "desc") {
    items = items.reverse();
  }

  const totalRecords = items.length;

  items = items.slice((page - 1) * perPage, page * perPage);

  return {
    totalRecords,
    items
  };
};

const DirectoryCreationForm = observer(({path, Close}) => {
  const [directory, setDirectory] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const collision = directory &&
    DirectoryContents({path, perPage: 100000}).items
      .find(item => item.name.toLowerCase() === directory.toLowerCase());

  const Submit = async () => {
    if(!directory || collision) { return; }

    setSubmitting(true);

    try {
      await objectStore.CreateDirectory({
        libraryId: objectStore.libraryId,
        objectId: objectStore.objectId,
        writeToken: objectStore.writeTokens[objectStore.objectId],
        directory: UrlJoin(path, directory)
      });

      Close(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal
      modalProps={{
        opened: true,
        centered: true,
      }}
      legend="Create Directory"
      disabled={!directory}
      submitting={submitting}
      validationError={
        !collision ? undefined :
          `Directory '${directory}' already exists`
      }
      onSubmit={Submit}
      Close={Close}
    >
      <TextInput
        label="Directory Name"
        placeholder="Directory..."
        value={directory}
        onKeyDown={onEnterPressed(Submit)}
        onChange={event => setDirectory(event.target.value)}
      />
    </FormModal>
  );
});

const ItemIcon = ({fullPath, name, isDirectory, isImage, isEncrypted=false, isReference=false, className=""}) => {
  const [fileUrl, setFileUrl] = useState(undefined);

  if(isDirectory) {
    return (
      <ImageIcon
        icon={FolderIcon}
        title="Directory"
        className={className}
      />
    );
  }

  if(isReference) {
    return (
      <ImageIcon
        icon={ReferenceFileIcon}
        title="S3 Reference File"
        className={className}
      />
    );
  }

  if(!isImage) {
    return (
      <ImageIcon
        icon={isEncrypted ? EncryptedFileIcon : FileIcon}
        title={isEncrypted ? "Encrypted File" : "File"}
        className={className}
      />
    );
  }

  // Image preview
  // TODO: Hover image
  return (
    <Tooltip
      hidden={!fileUrl}
      position="right"
      label={
        !fileUrl ? null :
          <img
            src={fileUrl}
            alt={name}
            key={fileUrl}
            className={S("file-preview-image__image")}
          />
      }
      className={S("file-preview-image__tooltip")}
    >
      <ImageIcon
        icon={isEncrypted ? EncryptedPictureIcon : PictureIcon}
        onMouseEnter={async () =>
          setFileUrl(
            await objectStore.GetFileUrl({
              libraryId: objectStore.libraryId,
              objectId: objectStore.objectId,
              writeToken: objectStore.writeTokens[objectStore.objectId],
              filePath: fullPath
            })
          )
        }
        className={className}
      />
    </Tooltip>
  );
};

const DownloadButton = observer(({filePath}) => {
  const [progress, setProgress] = useState(undefined);

  return (
    <IconButton
      icon={DownloadIcon}
      size="sm"
      progress={progress}
      onClick={async () => await objectStore.DownloadFile({
        libraryId: objectStore.libraryId,
        objectId: objectStore.objectId,
        writeToken: objectStore.writeTokens[objectStore.objectId],
        filePath,
        callback: ({bytesFinished, bytesTotal}) =>
          setProgress(
            bytesFinished >= bytesTotal ? undefined :
              (bytesFinished / bytesTotal) * 100
          )
      })}
    />
  );
});

const Files = observer(({path, setPath}) => {
  const [loadKey, setLoadKey] = useState(0);
  const [items, setItems] = useState({totalRecords: 0, items: []});

  const [showDirectoryCreation, setShowDirectoryCreation] = useState(false);
  const [showUpload, setShowUpload] = useState(false);

  return (
    <>
      <DataTable
        reloadKey={`${path}-${loadKey}`}
        records={items.items}
        totalRecords={items.totalRecords}
        filterDelay={100}
        Load={async params => setItems(DirectoryContents({path, ...params}))}
        rightActions={
          <>
            <Button onClick={() => setShowDirectoryCreation(true)}>
              Create Directory
            </Button>
            <Button onClick={() => setShowUpload(true)}>
              Upload Files
            </Button>
          </>
        }
        columns={[
          {
            accessor: "type",
            sortable: true,
            render: record => (
              <div className={S("table-item", "table-item--centered")}>
                <ItemIcon
                  {...record}
                  key={record.name}
                  className={S("table-item__icon")}
                />
              </div>
            ),
            width: 75,
            centered: true
          },
          {
            accessor: "name",
            sortable: true,
            render: record => !record.isDirectory ? record.name :
              <Linkish
                className={S("table-item")}
                onClick={() => setPath(UrlJoin(path, record.name))}
              >
                {record.name}
              </Linkish>
          },
          {
            accessor: "size",
            sortable: true,
            width: 150,
            render: record => record.isDirectory ?
              `${record.size} Items` :
              PrettyBytes(record.size)
          },
          {
            accessor: "actions",
            title: "",
            width: 120,
            render: record => (
              <div className={S("table-item", "table-item--actions")}>
                {
                  record.isDirectory ? null :
                    <DownloadButton filePath={record.fullPath} />
                }
                {
                  record.isDirectory || record.reference ? null :
                    <IconButton
                      icon={LinkIcon}
                      size="sm"
                      onClick={async () => {
                        const url = await objectStore.GetFileUrl({
                          libraryId: objectStore.libraryId,
                          objectId: objectStore.objectId,
                          writeToken: objectStore.writeTokens[objectStore.objectId],
                          filePath: record.fullPath
                        });

                        Copy(url);
                      }}
                    />
                }
                <IconButton
                  size="sm"
                  icon={DeleteIcon}
                  onClick={async () => await Confirm({
                    title: `Delete ${record.isDirectory ? "Directory" : "File"}`,
                    message: `Are you sure you want to delete this ${record.isDirectory ? "directory" : "file"}?`,
                    onConfirm: async () => {
                      await objectStore.DeleteFiles({
                        libraryId: objectStore.libraryId,
                        objectId: objectStore.objectId,
                        filePaths: [record.fullPath]
                      });

                      setLoadKey(loadKey + 1);
                    }
                  })}
                />
              </div>
            )
          }
        ]}
      />
      {
        !showDirectoryCreation ? null :
          <DirectoryCreationForm
            path={path}
            Close={success => {
              setShowDirectoryCreation(false);

              if(success) {
                setLoadKey(loadKey + 1);
              }
            }}
          />
      }
      {
        !showUpload ? null :
          <FileUploadModal
            path={path}
            Close={success => {
              setShowUpload(false);

              if(success) {
                setLoadKey(loadKey + 1);
              }
            }}
          />
      }
    </>
  );
});

const PathHeader = observer(({path, setPath}) => {
  const pathComponents = path.split("/");

  return (
    <div className={S("path")}>
      <IconButton
        icon={BackIcon}
        size="sm"
        disabled={!path || path === Path.dirname(path)}
        onClick={() => setPath(Path.dirname(path))}
        className={S("path__back")}
      />
      {
        pathComponents.map((dir, index) =>
          <>
            <button
              key={`item-${pathComponents.slice(0, index).join("/")}`}
              onClick={() => setPath(UrlJoin.apply(this, pathComponents.slice(0, index + 1)))}
              className={S("path__item")}
            >
              { dir === "." ? "Root" : dir }
            </button>
            {
              index >= pathComponents.length - 1 ? null :
                <div className={S("path__separator")}>
                  /
                </div>
            }
          </>
        )
      }
    </div>
  );
});

const FileBrowser = observer(() => {
  const [path, setPath] = useState(".");

  return (
    <div className={S("file-browser")}>
      <PathHeader path={path} setPath={setPath} />
      <Files path={path} setPath={setPath} />
    </div>
  );
});

export default FileBrowser;
