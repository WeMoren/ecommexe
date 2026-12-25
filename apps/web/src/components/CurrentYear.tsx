async function getCurrentYear() {
  "use cache";
  return new Date().getFullYear();
}

export default async function CurrentYear() {
  return <>{await getCurrentYear()}</>;
}
