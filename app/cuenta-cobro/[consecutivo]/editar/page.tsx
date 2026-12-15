import Link from "next/link";
import { notFound } from "next/navigation";
import CuentaCobroForm from "@/components/CuentaCobroForm";
import { getCuentaCobro } from "@/services/cuentaCobroService";
import styles from "../../cuenta-cobro.module.css";

export default async function EditarCuentaCobroPage({
  params,
}: {
  params: Promise<{ consecutivo: string }>;
}) {
  const { consecutivo } = await params;
  const cuenta = await getCuentaCobro(consecutivo);

  if (!cuenta) {
    notFound();
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.backLink} href="/historial">
          ← Volver al historial
        </Link>
        <h1 className={styles.title}>
          Editar cuenta de cobro {cuenta.consecutivo}
        </h1>
      </header>

      <div className={styles.content}>
        <CuentaCobroForm
          initial={{
            cliente: cuenta.cliente,
            items: cuenta.items,
            abono: 0,
            notas: cuenta.notas,
          }}
          edicion={{
            consecutivo: cuenta.consecutivo,
            abonos: cuenta.abonos ?? [],
          }}
        />
      </div>

      <footer className={styles.footer}>
        <span className={styles.footerIcon} aria-hidden="true">
          ⚒
        </span>
        <span>
          El Taller del Soldador — Soluciones metálicas con calidad, fuerza y
          compromiso
        </span>
      </footer>
    </main>
  );
}
