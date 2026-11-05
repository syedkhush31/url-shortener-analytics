import toast from "react-hot-toast";

export const copyText = async (text, message = "Copied to clipboard") => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(message);
  } catch (error) {
    console.error(error);
    toast.error("Could not copy. Copy it manually.");
  }
};
