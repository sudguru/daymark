import MarkdownPreviewComponent from "@uiw/react-markdown-preview/nohighlight";
import "@uiw/react-markdown-preview/markdown.css";

export default function MarkdownPreview({ source }: { source: string }) {
  return (
    <MarkdownPreviewComponent
      className="task-markdown-content"
      source={source}
      disableCopy
      wrapperElement={{ "data-color-mode": "light" }}
    />
  );
}
