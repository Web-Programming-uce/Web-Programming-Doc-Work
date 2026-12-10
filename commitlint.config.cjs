const titlePattern = /^(feat|fix|docs|test|chore|refactor|perf|ci)(\(WP-\d+\)|\(repo\))?: .+$/u;
module.exports = { titlePattern };

if (require.main === module && !titlePattern.test(process.argv[2] ?? '')) {
  console.error('Expected a Conventional Commits title, e.g. docs(WP-112): define review gates');
  process.exitCode = 1;
}
