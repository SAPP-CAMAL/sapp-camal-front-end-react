const HIGHLIGHT = /(los registros se eliminar[aá]n de forma autom[aá]tica e irreversible|borrado general de la informaci[oó]n(?: de forma autom[aá]tica)?)/gi;

export function LicenseMessage({ text }: { text: string }) {
  return (
    <>
      {text.split(HIGHLIGHT).map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-extrabold">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}
