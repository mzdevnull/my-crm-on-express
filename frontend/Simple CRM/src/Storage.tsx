import { useEffect, useRef, useState } from "react";
import "./Storage.css";

type VaultPage = "files" | "preview";
type VaultFile = {
  id: string;
  name: string;
  format: string;
  size: number;
  uploaded: string;
  file: File;
};

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function FileIcon({ format }: { format: string }) {
  const label = format.length > 4 ? format.slice(0, 4) : format;
  return <span className="vault-file-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none"><path d="M6 3.75h8l4 4v12.5H6z" /><path d="M14 3.75v4h4M9 13h6M9 16h6" /></svg><b>{label}</b></span>;
}

function StoragePage() {
  const [files, setFiles] = useState<VaultFile[]>([]);
  const [page, setPage] = useState<VaultPage>("files");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textPreview, setTextPreview] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const selectedFile = files.find((file) => file.id === selectedId) ?? null;

  useEffect(() => {
    if (page !== "preview" || !selectedFile) return;

    const extension = selectedFile.format.toLowerCase();
    if (["txt", "md", "csv", "json", "log", "xml", "html"].includes(extension) || selectedFile.file.type.startsWith("text/")) {
      let active = true;
      void selectedFile.file.text().then((text) => { if (active) setTextPreview(text); });
      setPreviewUrl(null);
      return () => { active = false; };
    }

    const url = URL.createObjectURL(selectedFile.file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [page, selectedFile]);

  function addFiles(fileList: FileList | null) {
    const added = Array.from(fileList ?? []).map((file, index): VaultFile => ({
      id: `${Date.now()}-${index}-${file.name}`,
      name: file.name,
      format: file.name.split(".").pop()?.toUpperCase() || "FILE",
      size: file.size,
      uploaded: new Date().toISOString().slice(0, 10),
      file,
    }));

    if (!added.length) return;
    setFiles((current) => [...added, ...current]);
    setNotice(`${added.length} file${added.length === 1 ? "" : "s"} added for this session`);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function openPreview(file: VaultFile) {
    setSelectedId(file.id);
    setNotice("");
    setTextPreview("");
    setPage("preview");
  }

  function deleteFile(file: VaultFile) {
    setFiles((current) => current.filter((item) => item.id !== file.id));
    setSelectedId(null);
    setPreviewUrl(null);
    setNotice(`${file.name} deleted`);
    setPage("files");
  }

  function downloadFile(file: VaultFile) {
    const url = URL.createObjectURL(file.file);
    const link = document.createElement("a");
    link.href = url;
    link.download = file.name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const isImage = selectedFile ? ["PNG", "JPG", "JPEG", "WEBP", "GIF", "SVG", "AVIF", "BMP"].includes(selectedFile.format) : false;
  const isPdf = selectedFile?.format === "PDF";
  const isText = selectedFile ? ["TXT", "MD", "CSV", "JSON", "LOG", "XML", "HTML"].includes(selectedFile.format) || selectedFile.file.type.startsWith("text/") : false;

  return (
    <main className="vault-app">
      {page === "files" ? (
        <section className="vault-content">
          <header className="vault-page-heading">
            <div><span className="vault-eyebrow">NORTHSTAR VAULT</span><h1>Storage</h1></div>
            <button className="vault-upload-button" type="button" onClick={() => fileInputRef.current?.click()}>Upload File</button>
          </header>

          {notice && <div className="vault-notice" role="status">{notice}<button type="button" aria-label="Dismiss message" onClick={() => setNotice("")}>×</button></div>}

          <div className="vault-table-scroll"><table className="vault-table"><thead><tr><th>FILE NAME</th><th>FORMAT</th><th>SIZE</th><th>DATE UPLOADED</th><th aria-label="Actions" /></tr></thead><tbody>
            {files.map((file) => <tr key={file.id}>
              <td><button className="vault-file-cell" type="button" onClick={() => openPreview(file)}><FileIcon format={file.format} /><strong>{file.name}</strong></button></td>
              <td><span className="vault-format-tag">{file.format}</span></td>
              <td>{formatSize(file.size)}</td>
              <td>{formatDate(file.uploaded)}</td>
              <td><button className="vault-delete-button" type="button" aria-label={`Delete ${file.name}`} title="Delete file" onClick={() => deleteFile(file)}><svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3" /></svg></button></td>
            </tr>)}
          </tbody></table>
            {files.length === 0 && <div className="vault-empty"><strong>No files yet</strong><span>Choose Upload File to add a file from your computer.</span></div>}
          </div>
          <input ref={fileInputRef} className="vault-file-input" type="file" multiple onChange={(event) => addFiles(event.target.files)} />
        </section>
      ) : selectedFile ? (
        <section className="vault-content vault-preview-content">
          <button type="button" className="vault-back-button" onClick={() => { setPage("files"); setNotice(""); }}>← All files</button>
          <header className="vault-preview-heading">
            <div className="vault-preview-title"><FileIcon format={selectedFile.format} /><div><h1>{selectedFile.name}</h1><p>{selectedFile.format} <i /> {formatSize(selectedFile.size)} <i /> Uploaded {formatDate(selectedFile.uploaded)}</p></div></div>
            <div className="vault-preview-actions"><button className="vault-secondary-button" type="button" onClick={() => downloadFile(selectedFile)}>Download</button><button className="vault-delete-action" type="button" onClick={() => deleteFile(selectedFile)}>Delete</button></div>
          </header>
          {notice && <div className="vault-notice" role="status">{notice}</div>}
          <div className="vault-preview-stage">
            {isImage && previewUrl ? <img className="vault-preview-image" src={previewUrl} alt={selectedFile.name} /> : null}
            {isPdf && previewUrl ? <iframe className="vault-preview-pdf" src={previewUrl} title={`Preview of ${selectedFile.name}`} /> : null}
            {isText ? <pre className="vault-preview-text">{textPreview || "Loading preview…"}</pre> : null}
            {!isImage && !isPdf && !isText && <div className="vault-preview-placeholder"><FileIcon format={selectedFile.format} /><span>Preview is not available for this file format.</span></div>}
          </div>
        </section>
      ) : (
        <section className="vault-content vault-missing-file"><p>This file is no longer available.</p><button className="vault-back-button" type="button" onClick={() => setPage("files")}>← All files</button></section>
      )}
    </main>
  );
}

export default StoragePage;
