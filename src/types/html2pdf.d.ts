// Type declarations for html2pdf.js
declare module 'html2pdf.js' {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Html2PdfOptions {
    margin?: number | number[];
    filename?: string;
    image?: { type?: string; quality?: number };
    html2canvas?: {
      scale?: number;
      useCORS?: boolean;
      logging?: boolean;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [key: string]: any;
    };
    jsPDF?: {
      unit?: string;
      format?: string | number[];
      orientation?: string;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [key: string]: any;
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any;
  }

  interface Html2Pdf {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    set(options: any): Html2Pdf;
    from(element: HTMLElement): Html2Pdf;
    save(): Promise<void>;
    outputPdf(): Promise<Blob>;
  }

  function html2pdf(): Html2Pdf;
  export default html2pdf;
}
