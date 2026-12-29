'use client';
import { FC, useMemo, useState } from "react";
import { toast } from "sonner";
import ReactQuill, { type Quill } from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";
import MediaModal from "@/app/(admin)/admin/media/components/MediaModal";
import { lightPicture } from "@/lib/light-picture";

type Props = {
  value: string;
  callBack: (value: string) => void;
  placeholder?: string;
};

/** How the editor writes a text with nothing in it. */
const EMPTY = "<p></p>";

/** The page of a product is never wider than this, and the browser picks the format. */
const lightCopy = (url: string) => lightPicture(url, 1200, "f_auto");

const QuillEditor: FC<Props> = ({ value, callBack,placeholder="Write here..." }) => {
  // Where the pictures picked in the media library go; null while the library is closed
  const [picking, setPicking] = useState<{ quill: Quill; index: number } | null>(null);

  const modules = useMemo(() => {
    // Quill calls these with its toolbar / uploader as `this`
    function pickFromLibrary(this: { quill: Quill }) {
      setPicking({ quill: this.quill, index: this.quill.getSelection(true).index });
    }

    // A picture that is dropped or pasted would be written into the text itself, megabytes
    // that every visitor of the product has to load: it goes through the library too
    function refuseFile(this: { quill: Quill }, range: { index: number }) {
      toast.info("Upload the picture in the Media Library, then pick it there");
      setPicking({ quill: this.quill, index: range.index });
    }

    return {
      clipboard: {
        matchVisual: false,
      },
      uploader: { handler: refuseFile },
      toolbar: {
        container: [
          [{ header: [1, 2, 3, 4, 5, 6, false] }],
          ["bold", "italic", "underline", "strike"],
          [
            { list: "ordered" },
            { list: "bullet" },
            { indent: "-1" },
            { indent: "+1" },
          ],
          ["link", "image"],
          [{ align: [] }],
          [{ color: [] }, { background: [] }],
          ["clean"],
        ],
        handlers: { image: pickFromLibrary },
      },
    };
  }, []);

  /**
   * The editor also reports a change when it starts up empty, which can be just after the
   * form got its saved text. Only a person can empty the text, or that would erase it.
   */
  const handleChange = (content: string, source: string) => {
    if (content !== EMPTY) callBack(content);
    else if (source === "user") callBack("");
  };

  const insertPictures = (urls: string[]) => {
    if (!picking) return;
    const { quill, index } = picking;
    urls.forEach((url, i) => quill.insertEmbed(index + i, "image", lightCopy(url), "user"));
    quill.setSelection(index + urls.length, 0, "silent");
  };

  return (
    <div className="">
      <ReactQuill
        theme="snow"
        placeholder={placeholder}
        value={value || EMPTY}
        onChange={(content, _delta, source) => handleChange(content, source)}
        modules={modules}
        className="quill-editor"
      />

      {picking && (
        <MediaModal
          open
          setOpen={(open) => {
            if (!open) setPicking(null);
          }}
          onSelect={insertPictures}
          imageLimit="multiple"
        />
      )}
    </div>
  );
};

export default QuillEditor;