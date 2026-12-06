// src/utils/savedPlaces.js

function getStorageKey(uid) {
  return `savedPlaces_${uid}`;
}

export function getSavedPlaces(uid) {
  if (!uid) return [];
  try {
    const raw = localStorage.getItem(getStorageKey(uid));
    const parsed = JSON.parse(raw || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function isPlaceSaved(uid, xid) {
  if (!uid || !xid) return false;
  return getSavedPlaces(uid).some((item) => item.xid === xid);
}

export function savePlace(uid, place) {
  if (!uid || !place?.xid) return [];
  const current = getSavedPlaces(uid);
  if (current.some((item) => item.xid === place.xid)) {
    return current;
  }
  const updated = [place, ...current];
  localStorage.setItem(getStorageKey(uid), JSON.stringify(updated));
  return updated;
}

export function removeSavedPlace(uid, xid) {
  if (!uid || !xid) return [];
  const updated = getSavedPlaces(uid).filter((item) => item.xid !== xid);
  localStorage.setItem(getStorageKey(uid), JSON.stringify(updated));
  return updated;
}