import { useState, useEffect, useCallback } from 'react';
import DataService from '../../service/axios';

export const useStarredFiles = (userId) => {
  const [starredFileIds, setStarredFileIds] = useState([]);
  const [starredFolders, setStarredFolders] = useState([]);

  const fetchStarredFiles = useCallback(async () => {
    try {
      const response = await DataService.get(`star/files/${userId}`);
      if (response.data.success) {
        setStarredFileIds(response.data.files.map(f => f.file_id));
      }
    } catch (error) {
      console.error("Error fetching starred files:", error);
    }
  }, [userId]);

  const fetchStarredFolders = useCallback(async () => {
    try {
      const response = await DataService.get(`star/folders/${userId}`);
      if (response.data.success) {
        setStarredFolders(response.data.folders.map(f => f.folder_id));
      }
    } catch (error) {
      console.error("Error fetching starred folders:", error);
    }
  }, [userId]);

  const refreshStars = useCallback(async () => {
    await Promise.all([fetchStarredFiles(), fetchStarredFolders()]);
  }, [fetchStarredFiles, fetchStarredFolders]);

  useEffect(() => {
    if (!userId) return;
    refreshStars();
  }, [userId, refreshStars]);

  return {
    starredFileIds,
    starredFolders,
    refreshStars
  };
};