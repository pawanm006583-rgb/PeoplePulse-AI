const IDENTITY_KEYS = new Set([
  'fullname',
  'name',
  'candidatename',
  'firstname',
  'lastname',
  'gender',
  'genderpresentation',
  'pronouns',
  'sex',
  'photo',
  'photograph',
  'photourl',
  'avatar',
  'imageurl',
  'email',
  'phone',
  'phonenumber',
  'age',
  'dob',
  'dateofbirth',
  'maritalstatus',
  'religion',
  'caste',
]);

function collectIdentityValues(obj, out = []) {
  if (!obj || typeof obj !== 'object') return out;
  if (Array.isArray(obj)) {
    obj.forEach((item) => collectIdentityValues(item, out));
    return out;
  }
  for (const [k, v] of Object.entries(obj)) {
    if (IDENTITY_KEYS.has(k.toLowerCase()) && typeof v === 'string' && v.trim().length > 1) {
      out.push(v.trim());
    } else if (v && typeof v === 'object') {
      collectIdentityValues(v, out);
    }
  }
  return out;
}

function redactValue(val, namesToRedact, strippedFields) {
  if (typeof val === 'string') {
    let result = val;
    for (const secretName of namesToRedact) {
      if (secretName.length > 2 && result.includes(secretName)) {
        result = result.split(secretName).join('[REDACTED]');
      }
    }
    return result;
  }
  if (Array.isArray(val)) {
    return val.map((item) => redactValue(item, namesToRedact, strippedFields));
  }
  if (val && typeof val === 'object') {
    const clean = {};
    for (const [k, v] of Object.entries(val)) {
      if (IDENTITY_KEYS.has(k.toLowerCase())) {
        strippedFields.add(k);
        continue;
      }
      clean[k] = redactValue(v, namesToRedact, strippedFields);
    }
    return clean;
  }
  return val;
}

export function sanitizeCandidateProfile(candidateProfile) {
  const strippedFields = new Set();
  const namesToRedact = collectIdentityValues(candidateProfile).filter(
    (v) => v.includes(' ') || v.includes('@')
  );
  const anonymizedProfile = redactValue(candidateProfile, namesToRedact, strippedFields);

  return {
    anonymizedProfile,
    strippedIdentityFields: Array.from(strippedFields),
  };
}
