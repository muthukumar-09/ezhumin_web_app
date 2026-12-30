const { getDb } = require('../config/firebase');

function serializeSnap(snap) {
    if (!snap || !snap.exists) return null;
    const data = snap.data() || {};
    return {
        ...data,
        _id: snap.id,
        id: data.id || snap.id
    };
}

function serializeDocs(qs) {
    return qs.docs.map(d => {
        const data = d.data() || {};
        return {
            ...data,
            _id: d.id,
            id: data.id || d.id
        };
    });
}

async function listAll(colName) {
    const qs = await getDb().collection(colName).get();
    return serializeDocs(qs);
}

async function getById(colName, id) {
    if (!id) return null;
    const snap = await getDb().collection(colName).doc(String(id)).get();
    return serializeSnap(snap);
}

async function findByField(colName, field, value) {
    const qs = await getDb().collection(colName).where(field, '==', value).limit(1).get();
    if (qs.empty) return null;
    return serializeSnap(qs.docs[0]);
}

async function findAllByField(colName, field, value) {
    const qs = await getDb().collection(colName).where(field, '==', value).get();
    return serializeDocs(qs);
}

async function createDoc(colName, payload, customId = null) {
    const now = new Date().toISOString();
    const docData = {
        ...payload,
        createdAt: payload.createdAt || now,
        updatedAt: now
    };
    const col = getDb().collection(colName);
    const ref = customId ? col.doc(String(customId)) : col.doc();
    await ref.set(docData);
    return { ...docData, _id: ref.id, id: docData.id || ref.id };
}

async function updateDoc(colName, id, patch) {
    const ref = getDb().collection(colName).doc(String(id));
    const snap = await ref.get();
    if (!snap.exists) return null;
    const now = new Date().toISOString();
    await ref.set({ ...patch, updatedAt: now }, { merge: true });
    const updated = await ref.get();
    return serializeSnap(updated);
}

async function upsertDoc(colName, id, payload) {
    const ref = getDb().collection(colName).doc(String(id));
    const snap = await ref.get();
    const now = new Date().toISOString();
    const data = snap.exists
        ? { ...payload, updatedAt: now }
        : { ...payload, createdAt: now, updatedAt: now };
    await ref.set(data, { merge: true });
    const saved = await ref.get();
    return serializeSnap(saved);
}

async function deleteDoc(colName, id) {
    const ref = getDb().collection(colName).doc(String(id));
    const snap = await ref.get();
    if (!snap.exists) return false;
    await ref.delete();
    return true;
}

function sortByDateDesc(list, field = 'createdAt') {
    return [...list].sort((a, b) => new Date(b[field] || 0) - new Date(a[field] || 0));
}

module.exports = {
    listAll,
    getById,
    findByField,
    findAllByField,
    createDoc,
    updateDoc,
    upsertDoc,
    deleteDoc,
    sortByDateDesc
};
