import FileBrowserStyles from "@/assets/stylesheets/modules/file-browser.module.scss";

import {useEffect, useState} from "react";
import {observer} from "mobx-react";
import {FormModal} from "@/components/Form";
import {CreateModuleClassMatcher} from "@/utils/Helpers";
import {Checkbox, Progress} from "@mantine/core";
import {Dropzone} from "@mantine/dropzone";
import ImageIcon from "@/components/ImageIcon";
import UrlJoin from "url-join";

import XIcon from "@/assets/icons/x.svg";
import UploadIcon from "@/assets/images/upload.png";
import FileIcon from "@/assets/icons/file.svg";
import PictureIcon from "@/assets/icons/image.svg";
import DataTable from "@/components/DataTable";
import PrettyBytes from "pretty-bytes";
import {IconButton} from "@/components/Components";
import {objectStore} from "@/stores";

const S = CreateModuleClassMatcher(FileBrowserStyles);

const IsImage = (name) => {
  const extension = name.split(".").pop();

  return ["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(extension);
};

const Upload = observer(({path, selectedFiles, setSelectedFiles}) => {
  return (
    <Dropzone
      multiple
      mx="auto"
      classNames={{
        root: S("file-upload__dropzone"),
        inner: S("file-upload__dropzone-content"),
      }}
      onDrop={async (files) => {
        if(!files || files.length === 0) {
          return;
        }

        setSelectedFiles([
          ...files.map(file => {
            const filename = (file.webkitRelativePath || file.name);
            const filepath = UrlJoin(path, filename.replace(/^\/+/g, "")).replace("./", "");

            // Add to list of files added
            return {
              filename: (file.webkitRelativePath || file.name),
              filepath,
              size: file.size,
              formatted: {
                name: file.name,
                path: filepath,
                type: "file",
                mime_type: file.type,
                size: file.size,
                data: file
              }
            };
          }),
          ...selectedFiles
        ]);
      }}
    >
      <Dropzone.Accept>
        <div className={S("file-upload__icon-container")}>
          <img src={UploadIcon} className={S("file-upload__icon")}/>
        </div>
      </Dropzone.Accept>
      <Dropzone.Reject>
        <div className={S("file-upload__icon-container")}>
          <ImageIcon size="xl" src={XIcon} className={S("file-upload__icon")}/>
        </div>
      </Dropzone.Reject>
      <Dropzone.Idle>
        <div className={S("file-upload__icon-container")}>
          <img src={UploadIcon} className={S("file-upload__icon")}/>
        </div>
      </Dropzone.Idle>
      <div className={S("file-upload__message")}>
        Drag and Drop Files
      </div>
      <div className={S("file-upload__message", "file-upload__message--action")}>
        Upload Files
      </div>
    </Dropzone>
  );
});

export const Files = observer(({selectedFiles, setSelectedFiles, uploading, progress}) => {
  const [loadKey, setLoadKey] = useState(1);
  const [records, setRecords] = useState({totalRecords: 0, records: []});

  const Load = async ({page, perPage, filter, sortBy, sortDirection}) => {
    let files = selectedFiles
      .filter(file => !filter || file.filename.toLowerCase().includes(filter.toLowerCase()))
      .sort((a, b) => {
        if(sortBy === "size") {
          return a.size < b.size ? -1 : 1;
        }

        return a.filename.toLowerCase() < b.filename.toLowerCase() ? -1 : 1;
      });

    if(sortDirection === "desc") {
      files = files.reverse();
    }

    setRecords({
      totalRecords: files.length,
      records: files.slice((page - 1) * perPage, page * perPage)
    });
  };

  useEffect(() => {
    // Reset whenever selected files or upload progress changes
    setLoadKey(loadKey + 1);
  }, [selectedFiles, JSON.stringify(progress)]);

  return (
    <DataTable
      loadKey={loadKey}
      records={records.records}
      totalRecords={records.totalRecords}
      noPageSizeSelection
      filterDelay={100}
      Load={Load}
      columns={[
        {
          accessor: "filename",
          sortable: true,
          render: record => (
            <div className={S("table-item")}>
              <div className={S("table-item__icon")}>
                <ImageIcon
                  icon={IsImage(record.filename) ? PictureIcon : FileIcon}
                  className={S("table-item__icon")}
                />
              </div>
              <div className={S("table-item__text")}>
                {record.filename}
              </div>
            </div>
          )
        },
        {
          accessor: "size",
          sortable: true,
          width: 120,
          render: record => record.size ? PrettyBytes(record.size) : null
        },
        {
          accessor: "progress",
          width: 200,
          hidden: !uploading,
          render: record => <Progress
            key={`progress-${record.formatted.path}`}
            value={progress?.[record.formatted.path] || 0}
          />
        },
        {
          accessor: "actions",
          title: "",
          width: 50,
          hidden: uploading,
          render: record => (
            <IconButton
              icon={XIcon}
              title="Remove File"
              size="sm"
              onClick={() => setSelectedFiles(
                selectedFiles.filter(file => file.filename !== record.filename)
              )}
            />
          )
        }
      ]}
    />
  );
});

const FileUploadModal = observer(({path="", type="files", Close}) => {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [encrypt, setEncrypt] = useState(false);
  const [progress, setProgress] = useState(undefined);
  const [uploading, setUploading] = useState(false);

  console.log(progress);
  return (
    <FormModal
      legend={type === "files" ? "Upload Files" : "Upload Parts"}
      disabled={selectedFiles.length === 0}
      modalProps={{
        opened: true,
        centered: true,
        size: selectedFiles.length === 0 ? 600 : 1400
      }}
      Close={uploading ? undefined : Close}
      className={S("file-upload-form")}
      onSubmit={async () => {
        setUploading(true);
        try {
          const Callback = status => {
            let newProgress = {};
            let totalUploaded = 0;
            let totalSize = 0;
            Object.keys(status).forEach(key => {
              newProgress[key] = ((status[key].uploaded || 0) / (status[key].total || 1)) * 100

              totalUploaded += (status[key].uploaded || 0);
              totalSize += (status[key].total || 0);
            });

            setProgress({
              totalUploaded,
              totalSize,
              fileProgress: newProgress
            });
          };

          if(type === "files") {
            await objectStore.UploadFiles({
              libraryId: objectStore.libraryId,
              objectId: objectStore.objectId,
              path,
              fileList: selectedFiles.map(file => file.formatted),
              encrypt,
              callback: Callback
            });
          } else if(type === "parts") {
            await objectStore.UploadParts({
              libraryId: objectStore.libraryId,
              objectId: objectStore.objectId,
              files: selectedFiles.map(file => file.formatted),
              encrypt,
              callback: Callback
            });
          }

          await objectStore.FinalizeContentObject({
            libraryId: objectStore.libraryId,
            objectId: objectStore.objectId
          });

          await new Promise(resolve => setTimeout(resolve, 2000));
        } catch(error) {
          setUploading(false);
          throw error;
        }
      }}
    >
      <div
        className={
          S(
            "file-upload",
            selectedFiles.length === 0 ? "file-upload--empty" : "",
            uploading ? "file-upload--uploading" : ""
          )}
      >
        {
          uploading ? null :
            <div className={S("file-upload__section", "file-upload__upload")}>
              <Upload
                path={path}
                selectedFiles={selectedFiles}
                setSelectedFiles={setSelectedFiles}
              />
            </div>
        }
        {
          selectedFiles.length === 0 ? null :
            <div className={S("file-upload__section", "file-upload__files")}>
              <Files
                selectedFiles={selectedFiles}
                setSelectedFiles={setSelectedFiles}
                uploading={uploading}
                progress={progress?.fileProgress}
              />
            </div>
        }
      </div>
      {
        !uploading ?
          <div className={S("right")}>
            <Checkbox
              label="Encrypt Files"
              checked={encrypt}
              px={10}
              onChange={() => setEncrypt(!encrypt)}
            />
          </div> :
          progress?.totalSize ?
            <div className={S("right", "file-upload__upload-stats")}>
              <span>{ PrettyBytes(progress.totalUploaded || 0) }</span>
              <span>/</span>
              <span>{ PrettyBytes(progress.totalSize) }</span>
              <span>({((progress.totalUploaded / progress.totalSize) * 100).toFixed(1)}%)</span>
              <span>Uploaded</span>
            </div> : null
      }
    </FormModal>
  );
});

export default FileUploadModal;
