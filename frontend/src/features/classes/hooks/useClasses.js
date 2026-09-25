import { useEffect, useState } from "react";
import { getApiError } from "../../../services/api.js";
import { listClasses } from "../api.js";

export const useClasses = () => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listClasses().then(({ data }) => {
      if (active) setClasses(data.classes || []);
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError, "Unable to load classes."));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return { classes, loading, error };
};
