const HIGHLIGHT = /(borrado general de la informaci[oó]n(?: de forma autom[aá]tica)?)/gi;

export function LicenseMessage({ text }: { text: string }) {
  return (
    <>
      {text.split(HIGHLIGHT).map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-extrabold underline">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}
