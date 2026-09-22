import { useEffect, useState } from "react";
import { api, getApiError } from "../services/api.js";

export const useSubjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api.get("/subjects").then(({ data }) => {
      if (active) setSubjects(data.subjects || []);
    }).catch((requestError) => {
      if (active) setError(getApiError(requestError, "Unable to load subjects."));
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  return { subjects, loading, error };
};
