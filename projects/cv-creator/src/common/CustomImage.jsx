import { useRef, useState } from "react";
import Avatar from "@mui/material/Avatar";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { PhotoCameraOutlined as PhotoCameraOutlinedIcon } from "@mui/icons-material";

const SIZE = 320; // px; plenty for a CV photo and small enough to save in the browser
const MAX_FILE_MB = 10;
const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

// Crops the picked image to a centred square and shrinks it, returning a
// data URL. Data URLs (unlike blob URLs) survive a page reload and work in the PDF.
function resizeImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Couldn't read that file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("That file isn't an image we can use."));
      img.onload = () => {
        const side = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = SIZE;
        canvas.height = SIZE;
        canvas
          .getContext("2d")
          .drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

const CustomImage = ({ photo, setPhoto, name }) => {
  const input = useRef(null);
  const [error, setError] = useState("");

  async function onFileChange(event) {
    const file = event.target.files[0];
    event.target.value = ""; // allow picking the same file again
    if (!file) return;
    // Check the file before reading it: only images, and not huge ones.
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Choose a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`That image is ${(file.size / 1024 / 1024).toFixed(1)} MB. Choose one under ${MAX_FILE_MB} MB.`);
      return;
    }
    try {
      setError("");
      setPhoto(await resizeImage(file));
    } catch (e) {
      setError(e.message);
    }
  }

  const initials = (name || "").split(" ").map((w) => w.charAt(0)).join("").slice(0, 2).toUpperCase();

  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Avatar src={photo || undefined} alt="" sx={{ width: 72, height: 72, fontSize: 26 }}>
        {initials || <PhotoCameraOutlinedIcon />}
      </Avatar>
      <div>
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" size="small" onClick={() => input.current.click()}>
            {photo ? "Change photo" : "Add photo"}
          </Button>
          {photo && (
            <Button size="small" color="error" onClick={() => setPhoto("")}>
              Remove
            </Button>
          )}
        </Stack>
        <Typography
          variant="caption"
          color={error ? "error" : "text.secondary"}
          display="block"
          sx={{ mt: 0.5 }}
          role={error ? "alert" : undefined}
        >
          {error || "Optional. A square, friendly headshot works best."}
        </Typography>
        <input ref={input} type="file" accept={ACCEPTED_TYPES.join(",")} hidden onChange={onFileChange} />
      </div>
    </Stack>
  );
};

export default CustomImage;
