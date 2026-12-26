import Link from "next/link";

export default function NotFound() {
  return (
    <div className="py-24 text-center">
      <h1 className="text-xl font-semibold">هاد الصفحة ما كايناش</h1>
      <Link href="/" className="btn mt-4">رجع للرئيسية</Link>
    </div>
  );
}
