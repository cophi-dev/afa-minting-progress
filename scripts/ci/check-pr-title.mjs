const title = (process.env.PR_TITLE ?? '').toLowerCase();
const labels = JSON.parse(process.env.LABELS_JSON ?? '[]').map((label) => label.name);

const blocked = /do not merge|nicht mergen/.test(title);
if (blocked && !labels.includes('force-merge')) {
  console.error(
    'PR title contains "DO NOT MERGE" or "NICHT MERGEN" without the force-merge label.',
  );
  process.exit(1);
}

console.log('PR title guard passed.');