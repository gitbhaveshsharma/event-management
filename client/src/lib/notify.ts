import toast from "react-hot-toast";
const opts = { duration: 3500 };
export const notify = {
  success: (message: string, id = message) => toast.success(message, { ...opts, id }),
  error: (message: string, id = message) => toast.error(message, { ...opts, id }),
  promise: <T>(
    promise: Promise<T>,
    messages: { loading: string; success: string; error: string },
    id: string,
  ) => toast.promise(promise, messages, { id }),
};
