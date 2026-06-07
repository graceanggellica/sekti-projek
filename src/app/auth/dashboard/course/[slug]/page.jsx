//auth/dashboard/course/[slug]/page.jsx
"use client";
import { Container, Title, Text, Group, Button, Box, Modal, Badge, Tooltip, Collapse, CopyButton, ActionIcon, Paper, Stack, Divider, Select } from "@mantine/core";
import { IconDownload, IconArrowLeft, IconBook, IconPlayerPlay, IconCode, IconSchool, IconCheck, IconChevronRight, IconChevronLeft, IconChevronDown, IconChevronUp, IconCopy, IconCopyCheck, IconBulb } from "@tabler/icons-react";
import { CodeHighlight } from "@mantine/code-highlight";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useRef } from "react";
import dynamic from "next/dynamic";
const RevealDeck = dynamic(() => import("@/components/RevealDeck"), { ssr: false });
const CodeEmbedSlide = dynamic(() => import("@/components/CodeEmbedSlide"), { ssr: false });
import ManualSlides from "@/components/ManualSlides";
import { upsertMaterialProgress, completeMaterial } from "@/lib/progressDb";
import { useXapiTracking } from "@/hooks/useXapiTracking";

// ── Contoh kode per materi (static map) ─────────────────────────────────────
const COURSE_EXAMPLES = {
  "introduction-oop": {
    title: "Contoh: Konsep Dasar OOP",
    description: "OOP merepresentasikan entitas dunia nyata sebagai objek dengan atribut dan method.",
    code: `public class Mahasiswa {
    String nama;
    int    nim;
    double ipk;

    public void belajar() {
        System.out.println(nama + " sedang belajar OOP");
    }

    public void tampilkanInfo() {
        System.out.println("Nama : " + nama);
        System.out.println("NIM  : " + nim);
        System.out.println("IPK  : " + ipk);
    }

    public static void main(String[] args) {
        Mahasiswa mhs = new Mahasiswa();
        mhs.nama = "Andi";
        mhs.nim  = 12345678;
        mhs.ipk  = 3.85;
        mhs.tampilkanInfo();
        mhs.belajar();
    }
}`
  },
  "class-object": {
    title: "Contoh: Class dan Object",
    description: "Class adalah blueprint, Object adalah instance dari class tersebut.",
    code: `public class Mobil {
    private String merek;
    private String warna;
    private int    kecepatan;

    public Mobil(String merek, String warna) {
        this.merek      = merek;
        this.warna      = warna;
        this.kecepatan  = 0;
    }

    public void tambahKecepatan(int nilai) {
        kecepatan += nilai;
        System.out.println(merek + " → " + kecepatan + " km/jam");
    }

    public void rem() {
        kecepatan = 0;
        System.out.println(merek + " berhenti.");
    }

    public static void main(String[] args) {
        Mobil m1 = new Mobil("Toyota", "Merah");
        Mobil m2 = new Mobil("Honda",  "Hitam");
        m1.tambahKecepatan(60);
        m1.rem();
        m2.tambahKecepatan(80);
    }
}`
  },
  "encapsulation": {
    title: "Contoh: Encapsulation",
    description: "Data disembunyikan dengan private, diakses hanya lewat getter/setter yang tervalidasi.",
    code: `public class RekeningBank {
    private String nomorRekening;
    private String namaPemilik;
    private double saldo;

    public RekeningBank(String nomor, String nama, double saldoAwal) {
        this.nomorRekening = nomor;
        this.namaPemilik   = nama;
        this.saldo         = saldoAwal;
    }

    public double getSaldo() { return saldo; }

    public boolean setor(double jumlah) {
        if (jumlah <= 0) { System.out.println("Jumlah tidak valid!"); return false; }
        saldo += jumlah;
        System.out.printf("Setor Rp %.0f → Saldo: Rp %.0f%n", jumlah, saldo);
        return true;
    }

    public boolean tarik(double jumlah) {
        if (jumlah <= 0 || jumlah > saldo) {
            System.out.println("Penarikan gagal! Saldo tidak mencukupi.");
            return false;
        }
        saldo -= jumlah;
        System.out.printf("Tarik Rp %.0f → Saldo: Rp %.0f%n", jumlah, saldo);
        return true;
    }

    public static void main(String[] args) {
        RekeningBank rek = new RekeningBank("BRI-001", "Maria", 500000);
        rek.setor(200000);
        rek.tarik(100000);
        rek.tarik(900000); // Gagal
        System.out.println("Saldo akhir: Rp " + rek.getSaldo());
    }
}`
  },
  "class-diagram": {
    title: "Contoh: Implementasi Class Diagram",
    description: "Mengimplementasikan relasi antar class dari diagram UML ke dalam kode Java.",
    code: `// Sistem Perpustakaan — implementasi class diagram
public class Buku {
    private String isbn;
    private String judul;
    private boolean tersedia = true;

    public Buku(String isbn, String judul) {
        this.isbn  = isbn;
        this.judul = judul;
    }
    public boolean isTersedia()        { return tersedia; }
    public void    setTersedia(boolean b) { tersedia = b; }
    public String  getJudul()          { return judul; }
}

public class Anggota {
    private String id, nama;
    public Anggota(String id, String nama) { this.id = id; this.nama = nama; }
    public String getNama() { return nama; }
}

public class Peminjaman {
    private Buku buku; private Anggota anggota; private String tanggal;

    public Peminjaman(Buku buku, Anggota anggota, String tanggal) {
        if (!buku.isTersedia()) throw new IllegalStateException("Buku tidak tersedia!");
        this.buku = buku; this.anggota = anggota; this.tanggal = tanggal;
        buku.setTersedia(false);
    }

    public void kembalikan() {
        buku.setTersedia(true);
        System.out.println(anggota.getNama() + " mengembalikan " + buku.getJudul());
    }
}`
  },
  "inheritance": {
    title: "Contoh: Inheritance",
    description: "Class anak mewarisi atribut & method class induk, lalu dapat meng-override perilakunya.",
    code: `public class Hewan {
    protected String nama;
    protected int    usia;

    public Hewan(String nama, int usia) {
        this.nama = nama;
        this.usia = usia;
    }

    public void makan() {
        System.out.println(nama + " sedang makan.");
    }

    public void bersuara() {
        System.out.println(nama + " mengeluarkan suara.");
    }
}

public class Anjing extends Hewan {
    private String ras;

    public Anjing(String nama, int usia, String ras) {
        super(nama, usia); // panggil constructor parent
        this.ras = ras;
    }

    @Override
    public void bersuara() { System.out.println(nama + ": Guk guk!"); }

    public void bermain() { System.out.println(nama + " bermain bola."); }
}

public class Kucing extends Hewan {
    public Kucing(String nama, int usia) { super(nama, usia); }

    @Override
    public void bersuara() { System.out.println(nama + ": Meong~"); }

    public static void main(String[] args) {
        Hewan[] hewan = { new Anjing("Rex", 3, "Herder"), new Kucing("Mimi", 2) };
        for (Hewan h : hewan) { h.makan(); h.bersuara(); } // Polymorphism!
    }
}`
  },
  "abstract-class-and-interface": {
    title: "Contoh: Abstract Class & Interface",
    description: "Abstract class memberi template, Interface mendefinisikan kontrak yang harus dipenuhi.",
    code: `// Abstract class: template dengan method wajib di-override
public abstract class Bentuk {
    protected String warna;
    public Bentuk(String warna) { this.warna = warna; }

    public abstract double hitungLuas();
    public abstract double hitungKeliling();

    public void tampilkan() {
        System.out.printf("%s [%s] | Luas: %.2f | Keliling: %.2f%n",
            getClass().getSimpleName(), warna, hitungLuas(), hitungKeliling());
    }
}

// Interface: kontrak tambahan
public interface Digambar {
    void gambar();
}

// Lingkaran: extends abstract class + implements interface
public class Lingkaran extends Bentuk implements Digambar {
    private double r;
    public Lingkaran(String warna, double r) { super(warna); this.r = r; }

    @Override public double hitungLuas()     { return Math.PI * r * r; }
    @Override public double hitungKeliling() { return 2 * Math.PI * r; }
    @Override public void   gambar()         { System.out.println("Menggambar lingkaran r=" + r); }
}

public class Main {
    public static void main(String[] args) {
        Lingkaran l = new Lingkaran("Biru", 7);
        l.tampilkan();
        l.gambar();
    }
}`
  },
  "gui-programming": {
    title: "Contoh: GUI Programming (Swing)",
    description: "Membuat antarmuka grafis interaktif menggunakan Java Swing.",
    code: `import javax.swing.*;
import java.awt.*;

public class AplikasiKalkulator extends JFrame {
    private JTextField inputA, inputB, hasil;

    public AplikasiKalkulator() {
        setTitle("Kalkulator Sederhana");
        setSize(300, 220);
        setDefaultCloseOperation(EXIT_ON_CLOSE);
        setLayout(new GridLayout(5, 2, 6, 6));

        add(new JLabel("Angka A:")); inputA = new JTextField(); add(inputA);
        add(new JLabel("Angka B:")); inputB = new JTextField(); add(inputB);

        for (String op : new String[]{"+", "-", "×", "÷"}) {
            JButton btn = new JButton(op);
            btn.addActionListener(e -> hitung(op));
            add(btn);
        }

        add(new JLabel("Hasil:"));
        hasil = new JTextField(); hasil.setEditable(false); add(hasil);

        setLocationRelativeTo(null);
        setVisible(true);
    }

    private void hitung(String op) {
        try {
            double a = Double.parseDouble(inputA.getText().trim());
            double b = Double.parseDouble(inputB.getText().trim());
            double res = switch (op) {
                case "+" -> a + b;
                case "-" -> a - b;
                case "×" -> a * b;
                case "÷" -> { if (b == 0) { hasil.setText("Error!"); yield 0; } yield a / b; }
                default   -> 0;
            };
            hasil.setText(String.valueOf(res));
        } catch (NumberFormatException ex) { hasil.setText("Input tidak valid!"); }
    }

    public static void main(String[] args) {
        SwingUtilities.invokeLater(AplikasiKalkulator::new);
    }
}`
  }
};

// ── Step item untuk navigator course section ──────────────────────────────────
function SectionStep({ icon: Icon, label, active, completed, onClick, disabled }) {
  return (
    <Tooltip label={label} position="top" withArrow>
      <Box
        onClick={() => { if (!disabled) onClick?.(); }}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
          cursor: disabled ? "default" : "pointer",
          opacity: disabled ? 0.7 : 1,
          textDecoration: "none",
          userSelect: "none",
        }}
      >
        <Box
          style={{
            width: 38,
            height: 38,
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: active
              ? "linear-gradient(135deg, #20c997, #0ca678)"
              : completed
              ? "var(--mantine-color-teal-1)"
              : "var(--mantine-color-gray-1)",
            border: active
              ? "2px solid #0ca678"
              : completed
              ? "2px solid var(--mantine-color-teal-4)"
              : "2px solid var(--mantine-color-gray-3)",
            boxShadow: active ? "0 4px 12px rgba(12,166,120,0.35)" : "none",
            transition: "all 0.25s ease",
          }}
        >
          {completed && !active ? (
            <IconCheck size={17} color="var(--mantine-color-teal-6)" stroke={2.5} />
          ) : (
            <Icon size={17} color={active ? "white" : completed ? "var(--mantine-color-teal-6)" : "var(--mantine-color-gray-5)"} stroke={2} />
          )}
        </Box>
        <Text size="10px" fw={active ? 800 : 600} c={active ? "teal.8" : completed ? "teal.6" : "gray.5"} style={{ whiteSpace: "nowrap" }}>
          {label}
        </Text>
      </Box>
    </Tooltip>
  );
}

function StepConnector({ completed }) {
  return (
    <Box
      style={{
        flex: 1,
        height: 2,
        marginBottom: 20,
        background: completed ? "linear-gradient(90deg, #20c997, #0ca678)" : "var(--mantine-color-gray-2)",
        borderRadius: 4,
        transition: "background 0.3s ease",
      }}
    />
  );
}

export default function CourseDetailPage() {
  const params = useParams();
  const router = useRouter();
  const slug = Array.isArray(params?.slug) ? params.slug[0] : params?.slug;

  const { isReady, trackPageView, trackInteraction, trackMaterialInitialized, trackSlideChanged, trackPdfDownload, trackMaterialCompleted } = useXapiTracking();

  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCongrats, setShowCongrats] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [associatedWeekId, setAssociatedWeekId] = useState(null);
  const [weekData, setWeekData] = useState(null);
  const deckRef = useRef(null);
  const [totalSlides, setTotalSlides] = useState(0);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isLastSlide, setIsLastSlide] = useState(false);
  const [showExample, setShowExample] = useState(false);

  const courseExample = COURSE_EXAMPLES[slug] ?? null;
  const [isOpeningWorkspace, setIsOpeningWorkspace] = useState(false);

  const handleTryInWorkspace = async () => {
    if (!courseExample) return;
    setIsOpeningWorkspace(true);
    try {
      // 1. Create a new project
      const createRes = await fetch("/api/workspaceProjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseExample.title,
          description: courseExample.description,
          type: "materi",
          visibility: "private",
        }),
      });
      if (!createRes.ok) throw new Error("Gagal membuat workspace");
      const project = await createRes.json();
      const workspaceId = project.primaryWorkspaceId;
      const projectId   = project.id;

      // 2. Inject example code into the workspace
      const codeContent = JSON.stringify({
        files:      { "Main.java": courseExample.code },
        activeFile: "Main.java",
        order:      ["Main.java"],
      });
      await fetch(`/api/workspaces/${workspaceId}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ codeContent }),
      });

      // 3. Open editor
      router.push(`/auth/dashboard/workspace/editor?projectId=${projectId}`);
    } catch (err) {
      console.error("Gagal membuka workspace:", err);
      alert("Gagal membuka workspace. Silakan coba lagi.");
      setIsOpeningWorkspace(false);
    }
  };

  const materialObjectId = useMemo(() => `/materials/${slug}`, [slug]);
  const currentPageUrl = typeof window !== "undefined" ? window.location.href : "";
  const storageKey = useMemo(() => `course:${slug}:lastSlide`, [slug]);
  const deckOptions = useMemo(() => ({ transition: "fade", controlsLayout: "edges", embedded: true, hash: false, slideNumber: true }), []);

  const generatedSlideSections = useMemo(() => {
    if (!Array.isArray(course?.slideRecords) || course.slideRecords.length === 0) return [];
    return course.slideRecords.map((slide, idx) => {
      const inferredIndex = typeof slide?.index === "number" ? slide.index : typeof slide?.page_index === "number" ? slide.page_index : idx;
      const key = slide?.id ?? `${course?.slug ?? slug}-slide-${inferredIndex}`;
      if (slide.kind === "CODE_EMBED" && slide.payload) {
        return (<section key={key} data-kind="CODE_EMBED"><CodeEmbedSlide payload={slide.payload} /></section>);
      }
      if ((slide?.kind === "PDF_PAGE" || !slide?.kind) && slide?.assetUrl) {
        return (<section key={key} data-kind={slide?.kind ?? "PDF_PAGE"}><Box component="img" src={slide.assetUrl} alt={`Slide ${inferredIndex + 1}`} style={{ width: "100%", height: "100%", objectFit: "contain" }} /></section>);
      }
      return (
        <section key={key} data-kind={slide?.kind ?? "UNKNOWN"}>
          <Box style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", padding: "var(--mantine-spacing-md)", textAlign: "center" }}>
            <Text c="dimmed">Slide tipe {slide?.kind ?? "UNKNOWN"} belum didukung.</Text>
          </Box>
        </section>
      );
    });
  }, [course?.slideRecords, course?.slug, slug]);

  const hasGeneratedSlides = generatedSlideSections.length > 0;

  useEffect(() => {
    if (isReady && course?.title) trackPageView(`Materi: ${course.title}`, currentPageUrl);
  }, [isReady, course?.title]);

  useEffect(() => {
    async function loadCourseData() {
      if (!slug) return;
      setLoading(true);
      try {
        const slidesPromise = fetch(`/api/materials/${encodeURIComponent(slug)}/slides`, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null)).catch(() => null);
        const manifestPromise = fetch(`/materials/${slug}/manifest.json`, { cache: "no-store" }).then((res) => (res.ok ? res.json() : null)).catch(() => null);
        const weeksPromise = fetch("/api/weeks", { cache: "no-store" }).then((res) => (res.ok ? res.json() : null)).catch(() => null);

        const [slidesPayload, manifest, weeksPayload] = await Promise.all([slidesPromise, manifestPromise, weeksPromise]);
        const materialFromApi = slidesPayload?.material ?? null;

        if (!manifest && !materialFromApi) throw new Error("Materi tidak ditemukan");

        const courseData = {
          slug,
          title: materialFromApi?.title || manifest?.title || slug,
          description: materialFromApi?.description ?? manifest?.description ?? "",
          pdfUrl: materialFromApi?.pdfUrl ?? manifest?.pdfUrl ?? null,
          totalSlides: materialFromApi?.totalSlides ?? manifest?.totalSlides ?? null,
          slideRecords: Array.isArray(materialFromApi?.slides) ? materialFromApi.slides : [],
          deckFile: manifest?.deckFile ?? null,
          manualSlides: Array.isArray(manifest?.slides) ? manifest.slides : [],
        };
        setCourse(courseData);

        if (Array.isArray(weeksPayload?.weeks)) {
          const currentWeek = weeksPayload.weeks.find((w) => w.material?.slug === slug);
          if (currentWeek) {
            setAssociatedWeekId(currentWeek.id);
            setWeekData(currentWeek);
          }
        }

        const progressRes = await fetch(`/api/progress?material_slug=${encodeURIComponent(slug)}`, { cache: "no-store" });
        if (progressRes.ok) {
          const { progress } = await progressRes.json();
          if (progress?.completed) setIsCompleted(true);
        }
      } catch (e) {
        console.error("Failed to load course details:", e);
        setCourse(null);
      } finally {
        setLoading(false);
      }
    }
    loadCourseData();
  }, [slug]);

  useEffect(() => {
    if (!isReady || !deckRef.current) return;
    const deckElement = deckRef.current.getRevealElement();
    if (!deckElement) return;
    const handlePrevClick = () => trackInteraction("material-page#reveal-prev-arrow", "Tombol: Navigasi Slide Sebelumnya (Panah)", currentPageUrl);
    const handleNextClick = () => trackInteraction("material-page#reveal-next-arrow", "Tombol: Navigasi Slide Berikutnya (Panah)", currentPageUrl);
    const prevButton = deckElement.querySelector(".navigate-left");
    const nextButton = deckElement.querySelector(".navigate-right");
    prevButton?.addEventListener("click", handlePrevClick);
    nextButton?.addEventListener("click", handleNextClick);
    return () => {
      prevButton?.removeEventListener("click", handlePrevClick);
      nextButton?.removeEventListener("click", handleNextClick);
    };
  }, [isReady, deckRef.current]);

  const handleDeckReady = (deck) => {
    deckRef.current = deck;
    const total = deck?.getTotalSlides?.() ?? (hasGeneratedSlides ? generatedSlideSections.length : course?.manualSlides?.length ?? 0);
    setTotalSlides(total);
    const savedSlideIndex = parseInt(localStorage.getItem(storageKey) || "0", 10);
    const initialSlide = savedSlideIndex > 0 && savedSlideIndex < total ? savedSlideIndex : 0;
    if (initialSlide > 0) deck.slide(initialSlide);
    setCurrentSlide(initialSlide);
    setIsLastSlide(initialSlide >= total - 1 && total > 1);
    if (!isCompleted) upsertMaterialProgress(slug, initialSlide, total);
    if (isReady && course?.title) trackMaterialInitialized(materialObjectId, course.title, total, currentPageUrl);
  };

  const handleSlideChanged = (event) => {
    const deck = deckRef.current;
    if (!deck) return;
    const toIndex = event?.indexh ?? 0;
    const fromIndex = currentSlide;
    const total = deck?.getTotalSlides?.() ?? (hasGeneratedSlides ? generatedSlideSections.length : course?.manualSlides?.length ?? 0);
    setCurrentSlide(toIndex);
    setTotalSlides(total);
    setIsLastSlide(toIndex >= total - 1 && total > 1);
    localStorage.setItem(storageKey, String(toIndex));
    if (!isCompleted) upsertMaterialProgress(slug, toIndex, total);
    if (isReady) trackSlideChanged(materialObjectId, fromIndex, toIndex, total, currentPageUrl);
  };

  const handleDownloadPdf = () => {
    const url = course?.pdfUrl;
    if (!url || typeof window === "undefined") return;
    trackInteraction("material-page#download-pdf-button", "Tombol: Unduh PDF", currentPageUrl);
    if (isReady) trackPdfDownload(url, course.title, currentPageUrl);
    try {
      const resolvedUrl = new URL(url, window.location.href);
      if (resolvedUrl.origin === window.location.origin) {
        const link = document.createElement("a");
        link.href = resolvedUrl.toString();
        link.download = `${course.title}.pdf`;
        link.click();
      } else {
        window.open(resolvedUrl.toString(), "_blank", "noopener,noreferrer");
      }
    } catch {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const handleCompleteMaterial = async () => {
    trackInteraction("material-page#complete-button", "Tombol: Selesai", currentPageUrl);
    const total = totalSlides || 0;
    if (total > 0) {
      const result = await completeMaterial(slug, total);
      if (!result.error) {
        setIsCompleted(true);
        localStorage.setItem(`${storageKey}:completed`, "true");
      }
    }
    if (isReady && course?.title) trackMaterialCompleted(materialObjectId, course.title, total, currentPageUrl);
    setShowCongrats(true);
  };

  const handleNextClick = () => {
    trackInteraction("material-page#manual-next-button", "Tombol: Next (manual)", currentPageUrl);
    deckRef.current?.next();
  };

  const handleBack = () => {
    trackInteraction("material-page#back-button", "Tombol: Kembali", currentPageUrl);
    if (associatedWeekId) {
      router.push(`/auth/dashboard/course/week/${associatedWeekId}`);
    } else {
      router.back();
    }
  };

  const handleCloseCongratsModal = () => {
    trackInteraction("material-page#congrats-modal-ok-button", "Tombol: Oke (Modal Selesai)", currentPageUrl);
    setShowCongrats(false);
    const destination = associatedWeekId ? `/auth/dashboard/course/week/${associatedWeekId}` : "/auth/dashboard/course";
    router.push(destination);
  };

  // Bangun daftar section dari weekData
  const sections = useMemo(() => {
    if (!weekData || !associatedWeekId) return [];
    const result = [];
    if (weekData.material?.slug) {
      result.push({ key: "material", label: "Materi", icon: IconBook, href: `/auth/dashboard/course/${weekData.material.slug}`, isCurrent: true });
    }
    if (weekData.video?.url) {
      result.push({ key: "video", label: "Video", icon: IconPlayerPlay, href: weekData.video.url, isExternal: true, isCurrent: false });
    }
    if (weekData.quiz?.id) {
      result.push({ key: "quiz", label: "Kuis", icon: IconSchool, href: `/auth/dashboard/quiz/${weekData.quiz.id}`, isCurrent: false });
    }
    if (weekData.codingTask) {
      result.push({ key: "coding", label: "Coding", icon: IconCode, href: `/auth/dashboard/course/week/${associatedWeekId}/task`, isCurrent: false });
    }
    return result;
  }, [weekData, associatedWeekId]);

  const navigateToSection = (section) => {
    if (section.isCurrent) return;
    trackInteraction(`material-page#section-${section.key}`, `Navigasi ke Section: ${section.label}`, currentPageUrl);
    if (section.isExternal) {
      window.open(section.href, "_blank", "noopener,noreferrer");
    } else {
      router.push(section.href);
    }
  };

  const handleSelectChange = (value) => {
    const target = sections.find((s) => s.key === value);
    if (target) navigateToSection(target);
  };

  if (loading)
    return (
      <Container size="xl" py="md">
        <Text>Loading materi...</Text>
      </Container>
    );
  if (!course)
    return (
      <Container size="xl" py="md">
        <Title order={3}>Materi tidak ditemukan</Title>
        <Text c="dimmed" my="md">Pastikan judul materi benar.</Text>
        <Button onClick={handleBack}>Kembali</Button>
      </Container>
    );

  return (
    <>
      <Container size="xl" py="md" pt={0}>
        <Title order={2} mb={4} fw={700} size="h3">{course.title}</Title>
        {course.description && (
          <Text c="dimmed" size="sm" mb="md" lineClamp={2}>{course.description}</Text>
        )}
        <Box>
          <RevealDeck options={deckOptions} style={{ height: "70vh" }} onReady={handleDeckReady} onSlideChanged={handleSlideChanged}>
            {hasGeneratedSlides ? generatedSlideSections : <ManualSlides basePath={`/materials/${slug}`} deckFile={course.deckFile} slides={course.manualSlides || []} />}
          </RevealDeck>
        </Box>

        {/* ── Slide Controls ────────────────────────────────────────────────── */}
        <Group justify="space-between" mt="xs" px="xs" align="center">
          <Group gap="xs">
            <Badge variant="light" color="gray" size="lg" radius="xl" style={{ fontVariantNumeric: "tabular-nums" }}>
              Slide {currentSlide + 1} / {totalSlides}
            </Badge>
            {!isLastSlide && totalSlides > 1 && (
              <Button
                color="teal"
                variant="light"
                radius="xl"
                size="xs"
                rightSection={<IconChevronRight size={13} />}
                onClick={handleNextClick}
                style={{ fontWeight: 700 }}
              >
                Selanjutnya
              </Button>
            )}
          </Group>

          {course?.pdfUrl && (
            <Button
              variant="subtle"
              color="blue"
              size="xs"
              radius="xl"
              leftSection={<IconDownload size={14} />}
              onClick={handleDownloadPdf}
            >
              Unduh PDF Materi
            </Button>
          )}
        </Group>

        {/* ── Example Writing Class Panel ───────────────────────────────────── */}
        {courseExample && (
          <Box mt="md">
            <Box
              p="sm"
              style={{
                background: "rgba(255,255,255,0.95)",
                backdropFilter: "blur(12px)",
                border: "1px solid var(--mantine-color-gray-2)",
                borderRadius: 20,
                boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
                overflow: "hidden",
              }}
            >
              {/* Header toggle */}
              <Group
                justify="space-between"
                align="center"
                style={{ cursor: "pointer", userSelect: "none" }}
                onClick={() => setShowExample((v) => !v)}
                px="xs"
                py={6}
              >
                <Group gap="xs">
                  <Box
                    style={{
                      width: 32, height: 32, borderRadius: 10,
                      background: "linear-gradient(135deg, #10b981, #3b82f6)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                    }}
                  >
                    <IconBulb size={17} color="white" stroke={2} />
                  </Box>
                  <Stack gap={0}>
                    <Text fw={800} size="sm" c="dark.8">Contoh Penulisan Class</Text>
                    <Text size="10px" c="dimmed" fw={600}>{courseExample.description}</Text>
                  </Stack>
                </Group>
                <ActionIcon variant="subtle" color="gray" size="sm" radius="xl">
                  {showExample ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
                </ActionIcon>
              </Group>

              <Collapse in={showExample}>
                <Divider my={8} mx="xs" />
                {/* Toolbar */}
                <Group justify="space-between" px="xs" mb={6}>
                  <Badge
                    variant="light"
                    color="teal"
                    size="sm"
                    radius="xl"
                    leftSection={<IconCode size={11} />}
                    fw={700}
                  >
                    Java
                  </Badge>
                  <CopyButton value={courseExample.code} timeout={2000}>
                    {({ copied, copy }) => (
                      <Button
                        size="compact-xs"
                        variant="subtle"
                        color={copied ? "teal" : "gray"}
                        leftSection={copied ? <IconCopyCheck size={13} /> : <IconCopy size={13} />}
                        onClick={copy}
                        radius="xl"
                        fw={700}
                      >
                        {copied ? "Tersalin!" : "Salin Kode"}
                      </Button>
                    )}
                  </CopyButton>
                </Group>

                {/* Code block */}
                <Box
                  style={{
                    borderRadius: 12,
                    overflow: "hidden",
                    border: "1px solid #e2e8f0",
                    maxHeight: 420,
                    overflowY: "auto",
                  }}
                >
                  <CodeHighlight
                    code={courseExample.code}
                    language="java"
                    withCopyButton={false}
                    styles={{
                      root: { borderRadius: 0 },
                      code: { fontSize: 13, lineHeight: 1.65, fontFamily: "'JetBrains Mono', 'Fira Code', monospace" },
                    }}
                  />
                </Box>

                {/* Footer: Coba di Workspace */}
                <Box px="xs" pt={10} pb="xs">
                  <Button
                    fullWidth
                    variant="gradient"
                    gradient={{ from: "#10b981", to: "#3b82f6", deg: 135 }}
                    radius="xl"
                    size="sm"
                    fw={800}
                    loading={isOpeningWorkspace}
                    rightSection={!isOpeningWorkspace && <IconChevronRight size={15} stroke={2.5} />}
                    onClick={handleTryInWorkspace}
                    style={{ boxShadow: "0 4px 14px rgba(16,185,129,0.3)" }}
                  >
                    Coba di Workspace
                  </Button>
                </Box>
              </Collapse>
            </Box>
          </Box>
        )}

        {/* ── Bottom Navigation Bar ─────────────────────────────────────────── */}
        <Box
          mt="md"
          p="md"
          style={{
            background: "rgba(255,255,255,0.95)",
            backdropFilter: "blur(12px)",
            border: "1px solid var(--mantine-color-gray-2)",
            borderRadius: 20,
            boxShadow: "0 4px 20px rgba(0,0,0,0.04)",
          }}
        >
          {/* Action Buttons Row: 3-column layout like Image 1 */}
          <Box style={{ display: "grid", gridTemplateColumns: "1fr auto 1fr", alignItems: "center", gap: 16, width: "100%" }}>
            {/* Left Column: Previous Section */}
            <Box style={{ display: "flex", justifyContent: "flex-start" }}>
              {(() => {
                const currentIndex = sections.findIndex((s) => s.isCurrent);
                const prevSec = currentIndex > 0 ? sections[currentIndex - 1] : null;

                if (prevSec) {
                  return (
                    <Button
                      variant="filled"
                      radius="md"
                      leftSection={<IconChevronLeft size={16} />}
                      onClick={() => navigateToSection(prevSec)}
                      style={{ backgroundColor: "#5a6268", color: "#fff", fontWeight: 600 }}
                    >
                      {prevSec.label}
                    </Button>
                  );
                } else {
                  return (
                    <Button
                      variant="filled"
                      radius="md"
                      leftSection={<IconChevronLeft size={16} />}
                      onClick={handleBack}
                      style={{ backgroundColor: "#5a6268", color: "#fff", fontWeight: 600 }}
                    >
                      {associatedWeekId ? "Kembali ke Week" : "Kembali"}
                    </Button>
                  );
                }
              })()}
            </Box>

            {/* Center Column: Jump to Select Dropdown */}
            <Box style={{ display: "flex", justifyContent: "center", minWidth: 220 }}>
              <Select
                placeholder="Jump to..."
                data={sections.map((s) => ({ value: s.key, label: s.label }))}
                value={sections.find((s) => s.isCurrent)?.key || null}
                onChange={handleSelectChange}
                radius="md"
                w={220}
                styles={{
                  input: {
                    fontWeight: 700,
                    textAlign: "center",
                    border: "1.5px solid #ced4da",
                    backgroundColor: "#fff",
                    color: "#495057",
                  },
                }}
              />
            </Box>

            {/* Right Column: Next Section */}
            <Box style={{ display: "flex", justifyContent: "flex-end" }}>
              {(() => {
                const currentIndex = sections.findIndex((s) => s.isCurrent);
                const nextSec = currentIndex !== -1 && currentIndex < sections.length - 1 ? sections[currentIndex + 1] : null;

                if (nextSec) {
                  return (
                    <Button
                      variant="filled"
                      radius="md"
                      rightSection={<IconChevronRight size={16} />}
                      onClick={() => navigateToSection(nextSec)}
                      style={{ backgroundColor: "#5a6268", color: "#fff", fontWeight: 600 }}
                    >
                      {nextSec.label}
                    </Button>
                  );
                } else {
                  return (
                    <Button
                      variant="gradient"
                      gradient={{ from: "teal", to: "green" }}
                      radius="md"
                      rightSection={<IconCheck size={16} />}
                      onClick={handleCompleteMaterial}
                      style={{ fontWeight: 700, boxShadow: "0 4px 12px rgba(12,166,120,0.2)" }}
                    >
                      Selesai & Lanjut
                    </Button>
                  );
                }
              })()}
            </Box>
          </Box>
        </Box>
      </Container>

      <Modal opened={showCongrats} onClose={() => setShowCongrats(false)} title="🎉 Materi Selesai!" centered radius="xl" overlayProps={{ blur: 4, opacity: 0.5 }}>
        <Text mb="md" size="sm">Kamu telah menyelesaikan semua slide materi ini. Yuk lanjutkan ke aktivitas berikutnya!</Text>
        <Group justify="end">
          <Button color="teal" radius="xl" onClick={handleCloseCongratsModal} leftSection={<IconCheck size={16} />}>Lanjutkan</Button>
        </Group>
      </Modal>
    </>
  );
}
