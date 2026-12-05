import { useEffect } from 'react';

export function useDocumentTitle(appName: string, petName: string) {
  useEffect(() => {
    const cleanPetName = petName.trim();
    document.title = cleanPetName ? `${cleanPetName} · ${appName}` : appName;
  }, [appName, petName]);
}
