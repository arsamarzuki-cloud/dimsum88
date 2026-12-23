import Shop from "@/components/Shop";
import Admin from "@/components/Admin";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}) {
  const path = "/" + ((await params).slug || []).join("/");
  if (/^\/admin(\/(login|produk|laporan|pesanan))?$/.test(path))
    return <Admin path={path} />;
  if (
    !/^\/(cari|keranjang|checkout|pesanan|chatbot|(produk|pesanan)\/[\w-]+)?$/.test(
      path,
    )
  )
    notFound();
  return <Shop path={path} />;
}
