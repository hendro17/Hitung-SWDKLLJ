import { describe, it, expect } from 'vitest'
import { hitungPerhitungan } from '../../src/domain/hitung'
import type { TarifGolongan, HasilPerhitungan, InputHitung, KodeTransaksi } from '../../src/domain/types'

// Fixture 9 baris = isi PERSIS contracts/csv-tarif.md (sumber tarif hanya CSV)
const TARIF: TarifGolongan[] = [
  { golongan: 'A', deskripsi: 'Kendaraan Khusus (Ambulance, Damkar, dsb)', defaultCc: 2499, kartuDana: 3000, tarifPokok: 0, tarifDendaMaksimal: 0, konstantaDendaTriwulan: 0, konstantaPokokPerbulan: 0 },
  { golongan: 'B', deskripsi: 'Alat Berat (Exavator, Crane, dsb)', defaultCc: 2499, kartuDana: 3000, tarifPokok: 20000, tarifDendaMaksimal: 20000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'C1', deskripsi: 'Sepeda Motor Roda 2 / Roda 3', defaultCc: 150, kartuDana: 3000, tarifPokok: 32000, tarifDendaMaksimal: 32000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'C2', deskripsi: 'Sepeda Motor Sport > 250cc', defaultCc: 255, kartuDana: 3000, tarifPokok: 80000, tarifDendaMaksimal: 80000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'DP', deskripsi: 'Minibus, Jeep, Sedan, Pickup Ang. Barang', defaultCc: 1500, kartuDana: 3000, tarifPokok: 140000, tarifDendaMaksimal: 100000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'DU', deskripsi: 'Minibus Angkutan Umum sd. 1600cc', defaultCc: 1500, kartuDana: 3000, tarifPokok: 70000, tarifDendaMaksimal: 70000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'EP', deskripsi: 'Bus dan Microbus Bukan Ang. Umum', defaultCc: 3000, kartuDana: 3000, tarifPokok: 150000, tarifDendaMaksimal: 100000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'EU', deskripsi: 'Bus / Microbus Angkutan Umum, Minibus Ang. Umum > 1600cc', defaultCc: 3000, kartuDana: 3000, tarifPokok: 87000, tarifDendaMaksimal: 87000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 },
  { golongan: 'F', deskripsi: 'Truck / Ang. Barang > 2400cc', defaultCc: 2499, kartuDana: 3000, tarifPokok: 160000, tarifDendaMaksimal: 100000, konstantaDendaTriwulan: 0.25, konstantaPokokPerbulan: 0.083333333 }
]

const tarifOf = (g: (typeof TARIF)[number]['golongan']) => TARIF.find((t) => t.golongan === g)!

// Skenario dasar terverifikasi: due 26 Mei 2024, hari ini 27 Agu 2026 (business-logic §9)
const HARI_INI = new Date(2026, 7, 27)
const DUE = new Date(2024, 4, 26)

function hitung(
  transaksi: KodeTransaksi,
  golongan: (typeof TARIF)[number]['golongan'],
  due = DUE,
  hariIni = HARI_INI,
  keringananAktif = false
): HasilPerhitungan {
  const input: InputHitung = { transaksi, dueDateOriginal: due, golongan }
  return hitungPerhitungan(input, tarifOf(golongan), hariIni, { keringananAktif })
}

describe('hitungPerhitungan — contoh terverifikasi EKSAK (domain-api §6)', () => {
  it('PERPANJANGAN C1 2024-05-26/2026-08-27 → total 185.000 & JTS 26 Mei 2027', () => {
    const r = hitung('PERPANJANGAN', 'C1')
    expect(r.status).toBe('rincian')
    expect(r.keterlambatan).toBe('2 tahun, 3 bulan, 1 hari')
    expect(r.pokokBerjalan).toBe(35000)
    expect(r.dendaBerjalan).toBe(16000)
    expect(r.pokokTunggakan1).toBe(35000)
    expect(r.dendaTunggakan1).toBe(32000)
    expect(r.pokokTunggakan2).toBe(35000)
    expect(r.dendaTunggakan2).toBe(32000)
    expect(r.pokokTunggakan3).toBe(0)
    expect(r.dendaTunggakan3).toBe(0)
    expect(r.pokokTunggakan4).toBe(0)
    expect(r.dendaTunggakan4).toBe(0)
    expect(r.pokokProrata).toBe(0)
    expect(r.totalPremi).toBe(185000)
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2027, 4, 26))
  })

  it('BALIK_NAMA Case A → total 188.000 & JTS 27 Agu 2027 (hariIni+1 tahun)', () => {
    const r = hitung('BALIK_NAMA', 'C1')
    expect(r.status).toBe('rincian')
    expect(r.dendaBerjalan).toBe(8000)
    expect(r.pokokProrata).toBe(11000)
    expect(r.totalPremi).toBe(188000)
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2027, 7, 27))
  })

  it('MUTASI_KELUAR → total 134.000 & JTS 26 Mei 2026 (anchorDate)', () => {
    const r = hitung('MUTASI_KELUAR', 'C1')
    expect(r.status).toBe('rincian')
    expect(r.pokokBerjalan).toBe(0)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.pokokProrata).toBe(0)
    expect(r.pokokTunggakan1).toBe(35000)
    expect(r.dendaTunggakan1).toBe(32000)
    expect(r.pokokTunggakan2).toBe(35000)
    expect(r.dendaTunggakan2).toBe(32000)
    expect(r.totalPremi).toBe(134000)
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2026, 4, 26))
  })

  it('MUTASI_MASUK identik BALIK_NAMA → total 188.000', () => {
    const r = hitung('MUTASI_MASUK', 'C1')
    expect(r.totalPremi).toBe(188000)
    expect(r.dendaBerjalan).toBe(8000)
    expect(r.pokokProrata).toBe(11000)
  })
})

describe('hitungPerhitungan — aturan umum', () => {
  it('Golongan A: total bundled 3.000 per pokok; tanpa pokok = 0 (kartu ikut pokok)', () => {
    // A ikut aturan baru: pokok = 0+3000 = 3000 per slot, denda 0
    // Case overdue normal (HARI_INI 27 Agu 2026, due 26 Mei 2024, gap -93): berjalan+2 tunggakan
    const r = hitung('PERPANJANGAN', 'A', new Date(2024, 4, 26), HARI_INI)
    expect(r.pokokBerjalan).toBe(3000)
    expect(r.pokokTunggakan1).toBe(3000)
    expect(r.pokokTunggakan2).toBe(3000)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    expect(r.pokokProrata).toBe(0)
    expect(r.totalPremi).toBe(9000)

    // Anchor di masa depan + overdue (gap>30, due 26 Mei 2024, hari 1 Jan 2026, gap 145):
    // anniversary-based → 1 tunggakan + berjalan 2026 (start 26 Mei 2025)
    const rFutureAnchor = hitung('PERPANJANGAN', 'A', new Date(2024, 4, 26), new Date(2026, 0, 1))
    expect(rFutureAnchor.pokokBerjalan).toBe(3000)
    expect(rFutureAnchor.pokokTunggakan1).toBe(3000)
    expect(rFutureAnchor.pokokTunggakan2).toBe(0)
    expect(rFutureAnchor.totalPremi).toBe(6000)

    // Belum jatuh tempo (gap>30, tunggakanCount=0) → total 0, kartu tidak dihitung
    const rBelum = hitung('PERPANJANGAN', 'A', new Date(2026, 9, 6), HARI_INI)
    expect(rBelum.status).toBe('belum-jatuh-tempo')
    expect(rBelum.totalPremi).toBe(0)
    expect(rBelum.pokokBerjalan).toBe(0)
  })

  it('denda tunggakan = tarif_denda_maksimal flat; pokok = tarif_pokok + kartu_dana', () => {
    const r = hitung('PERPANJANGAN', 'EP') // pokok 150000, denda maks 100000, bundled = 153000
    expect(r.pokokBerjalan).toBe(153000)
    expect(r.pokokTunggakan1).toBe(153000)
    expect(r.dendaTunggakan1).toBe(100000)
    expect(r.dendaBerjalan).toBe(75000) // Q2: min(2×0.25×150000=75000, 100000)
  })

  it('block belum-jatuh-tempo hanya PERPANJANGAN (tunggakanCount=0 && gapDays>30)', () => {
    const future = new Date(2026, 9, 6) // 40 hari setelah HARI_INI
    const r = hitung('PERPANJANGAN', 'C1', future, HARI_INI)
    expect(r.status).toBe('belum-jatuh-tempo')
    expect(r.totalPremi).toBe(0)
    expect(r.keterlambatan).toBe('0 tahun, 0 bulan, 0 hari')
  })

  it('block TIDAK muncul utk BALIK_NAMA / MUTASI_* walaupun gap>30', () => {
    const future = new Date(2026, 9, 6)
    for (const t of ['BALIK_NAMA', 'MUTASI_KELUAR', 'MUTASI_MASUK'] as const) {
      expect(hitung(t, 'C1', future, HARI_INI).status).not.toBe('belum-jatuh-tempo')
    }
  })

  it('lunas Case B (due > hariIni+1 tahun) → total 0', () => {
    const r = hitung('BALIK_NAMA', 'C1', new Date(2030, 0, 1), HARI_INI)
    expect(r.status).toBe('lunas')
    expect(r.totalPremi).toBe(0)
    expect(r.pokokProrata).toBe(0)
    expect(r.dendaBerjalan).toBe(0)
  })

  it('keringanan aktif → semua denda 0, pokok bundled tak berubah', () => {
    const normal = hitung('PERPANJANGAN', 'C1')
    const r = hitung('PERPANJANGAN', 'C1', DUE, HARI_INI, true)
    expect(r.keringananDiterapkan).toBe(true)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    expect(r.dendaTunggakan2).toBe(0)
    expect(r.pokokBerjalan).toBe(normal.pokokBerjalan)
    expect(r.pokokTunggakan1).toBe(35000)
    expect(r.jatuhTempoSelanjutnya).toEqual(normal.jatuhTempoSelanjutnya)
  })

  it('cap 4 tunggakan: telat >4 tahun tetap 4 slot; 4 tahun + 1 hari → 4 slot', () => {
    const r = hitung('PERPANJANGAN', 'C1', new Date(2021, 4, 26), HARI_INI) // 5 tahun
    expect(r.keterlambatan).toBe('4 tahun, 3 bulan, 1 hari')
    expect(r.pokokTunggakan4).toBe(35000)
    const r2 = hitung('PERPANJANGAN', 'C1', new Date(2022, 7, 26), HARI_INI) // 4 tahun + 1 hari
    expect(r2.keterlambatan).toBe('4 tahun, 0 bulan, 1 hari')
    expect(r2.pokokTunggakan4).toBe(35000)
  })

  it('sampling SC-003: keempat transaksi × 9 golongan konsisten (tarif identik, alur beda)', () => {
    for (const g of ['A', 'B', 'C1', 'C2', 'DP', 'DU', 'EP', 'EU', 'F'] as const) {
      const t = tarifOf(g)
      const bundled = t.tarifPokok + t.kartuDana
      const perpanjangan = hitung('PERPANJANGAN', g)
      expect(perpanjangan.pokokBerjalan).toBe(bundled)
      expect(perpanjangan.dendaTunggakan1).toBe(t.tarifDendaMaksimal)
      // total konsisten: perpanjangan + prorata = balik_nama (denda berjalan BN/MM bisa turun ikut triwulan prorata)
      const balik = hitung('BALIK_NAMA', g)
      expect(balik.pokokTunggakan1).toBe(perpanjangan.pokokTunggakan1)
      expect(balik.totalPremi).toBe(
        perpanjangan.totalPremi - perpanjangan.dendaBerjalan + balik.dendaBerjalan + balik.pokokProrata
      )
      expect(balik.pokokProrata).toBeGreaterThan(0)
      const keluar = hitung('MUTASI_KELUAR', g)
      expect(keluar.pokokBerjalan).toBe(0)
      expect(keluar.dendaBerjalan).toBe(0)
      expect(keluar.pokokTunggakan1).toBe(perpanjangan.pokokTunggakan1)
    }
  })

  it('bulan prorata string utk BALIK_NAMA/MUTASI_MASUK', () => {
    const r = hitung('BALIK_NAMA', 'C1')
    expect(r.bulanProrata).toBe(3)
    expect(hitung('PERPANJANGAN', 'C1').bulanProrata).toBe(0)
    expect(hitung('MUTASI_KELUAR', 'C1').bulanProrata).toBe(0)
  })

  it('jatuhTempoSelanjutnya dd MMMM yyyy via Intl id-ID', () => {
    const r = hitung('PERPANJANGAN', 'C1')
    const fmt = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
    expect(fmt.format(r.jatuhTempoSelanjutnya)).toBe('26 Mei 2027')
  })
})

// §9.2/§9.4: Balik Nama & Mutasi Masuk — JTS pindah ke hariIni+1 tahun → prorata pokok.
describe('BALIK_NAMA / MUTASI_MASUK — skema prorata (§9.2, §9.4)', () => {
  it('Case B: due > hariIni (STNK berlaku) → prorata saja, tanpa berjalan/denda/tunggakan', () => {
    // due 26 Mei 2027, anniversary 26 Mei 2026 → 27 Agu = 3 bln → 32k×3/12+3k = 11.000
    const r = hitung('BALIK_NAMA', 'C1', new Date(2027, 4, 26), HARI_INI)
    expect(r.status).toBe('rincian')
    expect(r.pokokBerjalan).toBe(0)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.pokokTunggakan1).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    expect(r.bulanProrata).toBe(3)
    expect(r.pokokProrata).toBe(11000)
    expect(r.totalPremi).toBe(11000)
    expect(r.keterlambatan).toBe('0 tahun, 0 bulan, 0 hari')
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2027, 7, 27))
  })

  it('Case B: due 2 Sep 2026 (gap +6) → 12 bln jadi Berjalan, prorata 0', () => {
    // 2 Sep 2025 → 27 Agu 2026 = 11 bln 25 hari → 12 bln → jadi Berjalan 35.000, prorata 0
    const r = hitung('BALIK_NAMA', 'C1', new Date(2026, 8, 2), HARI_INI)
    expect(r.pokokBerjalan).toBe(35000)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.bulanProrata).toBe(0)
    expect(r.pokokProrata).toBe(0)
    expect(r.totalPremi).toBe(35000)
  })

  it('Case A mid-cycle: due 26 Des 2025 (expired 8 bln, anchor >30d) → berjalan+denda+prorata, TIDAK nol', () => {
    // prorataMulai 26 Des 2025 → 27 Agu 2026 = 8 bln 1 hari → 8 bln → 24.400
    // denda: 244 hari → Q3 = 24.000; berjalan bundled 35.000; tunggakan 0
    const r = hitung('BALIK_NAMA', 'C1', new Date(2025, 11, 26), HARI_INI)
    expect(r.status).toBe('rincian')
    expect(r.pokokBerjalan).toBe(35000)
    expect(r.dendaBerjalan).toBe(24000)
    expect(r.pokokTunggakan1).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    expect(r.bulanProrata).toBe(8)
    expect(r.pokokProrata).toBe(24400)
    expect(r.totalPremi).toBe(83400)
    expect(r.keterlambatan).toBe('0 tahun, 8 bulan, 1 hari')
  })

  it('Case A window: due 20 Sep 2025 (anchor 24d lagi) → Berjalan + prorata 11 bln (periode terakhir jadi Berjalan)', () => {
    // Berjalan [20 Sep 2025, 20 Sep 2026], denda 341 hari → Q4 32.000; prorata [20 Sep 2026, 27 Agu 2027] = 11 bln 32.400
    const r = hitung('BALIK_NAMA', 'C1', new Date(2025, 8, 20), HARI_INI)
    expect(r.pokokBerjalan).toBe(35000)
    expect(r.dendaBerjalan).toBe(32000)
    expect(r.pokokTunggakan1).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    expect(r.bulanProrata).toBe(11)
    expect(r.pokokProrata).toBe(32400)
    expect(r.totalPremi).toBe(99400)
  })

  it('MUTASI_MASUK identik BALIK_NAMA untuk band mid-cycle', () => {
    const due = new Date(2025, 11, 26)
    const bn = hitung('BALIK_NAMA', 'C1', due, HARI_INI)
    const mm = hitung('MUTASI_MASUK', 'C1', due, HARI_INI)
    expect(mm.totalPremi).toBe(bn.totalPremi)
    expect(mm.pokokProrata).toBe(bn.pokokProrata)
    expect(mm.bulanProrata).toBe(bn.bulanProrata)
    expect(mm.keterlambatan).toBe(bn.keterlambatan)
  })
})

// ✅ TERVALIDASI 2026-09-18 (business-logic §13.1 CLOSED) — contoh angka user.
describe('§13.1 TERVALIDASI — BALIK_NAMA Case B prorata anniversary = due − 1 tahun', () => {
  const HARI = new Date(2026, 8, 18) // 18 Sep 2026
  it('due 10 Nov 2026 → rincian, 10 bulan prorata Rp29.700, JTS 18 Sep 2027', () => {
    const r = hitung('BALIK_NAMA', 'C1', new Date(2026, 10, 10), HARI)
    expect(r.status).toBe('rincian')
    expect(r.totalOverdueYears).toBe(0)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    // anniversary = 10 Nov 2025 → 18 Sep 2026 = 10 bulan penuh + 8 hari (≤15 → tetap 10)
    expect(r.bulanProrata).toBe(10)
    expect(r.pokokProrata).toBe(29700)
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2027, 8, 18))
  })
  it('due 10 Okt 2027 (> hari+1 tahun) → lunas, 0 bulan / masih berlaku', () => {
    const r = hitung('BALIK_NAMA', 'C1', new Date(2027, 9, 10), HARI)
    expect(r.status).toBe('lunas')
    expect(r.totalPremi).toBe(0)
    expect(r.bulanProrata).toBe(0)
    expect(r.pokokProrata).toBe(0)
  })
})

// Pinning perilaku anniversary-based (tunggakanCount subtraction) — GitNexus HIGH: bangunDataPeriode.
describe('tunggakanCount anniversary-based — subtraction mid-cycle', () => {
  it('MUTASI_KELUAR due 26 Des 2025 (gap 121, raw 1→0) → semua slot 0, total 0', () => {
    const r = hitung('MUTASI_KELUAR', 'C1', new Date(2025, 11, 26), HARI_INI)
    expect(r.status).toBe('rincian')
    expect(r.pokokTunggakan1).toBe(0)
    expect(r.dendaTunggakan1).toBe(0)
    expect(r.totalPremi).toBe(0)
    expect(r.keterlambatan).toBe('0 tahun, 8 bulan, 1 hari')
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2026, 11, 26))
  })

  it('PERPANJANGAN due tahun depan → belum-jatuh-tempo (blok, bukan tagih+denda)', () => {
    const r = hitung('PERPANJANGAN', 'C1', new Date(2027, 2, 6), HARI_INI)
    expect(r.status).toBe('belum-jatuh-tempo')
    expect(r.totalPremi).toBe(0)
    expect(r.pokokBerjalan).toBe(0)
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2027, 2, 6))
  })
})

// ✅ TERVALIDASI 2026-09-18 (business-logic §13.2 CLOSED) — contoh angka user.
describe('§13.2 TERVALIDASI — MUTASI_KELUAR ambang 365 hari', () => {
  const HARI = new Date(2026, 8, 18) // 18 Sep 2026
  it('selisih < 365 hari (due 10 Jan 2026) → total 0, JTS = due', () => {
    const r = hitung('MUTASI_KELUAR', 'C1', new Date(2026, 0, 10), HARI)
    expect(r.status).toBe('rincian')
    expect(r.totalPremi).toBe(0)
    expect(r.pokokBerjalan).toBe(0)
    expect(r.pokokTunggakan1).toBe(0)
    expect(r.keterlambatan).toBe('0 tahun, 8 bulan, 8 hari')
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2026, 0, 10))
  })
  it('selisih > 365 hari (due 10 Jan 2025) → tunggakan1 35.000 + denda 32.000, JTS 10 Jan 2026', () => {
    const r = hitung('MUTASI_KELUAR', 'C1', new Date(2025, 0, 10), HARI)
    expect(r.status).toBe('rincian')
    expect(r.pokokBerjalan).toBe(0)
    expect(r.dendaBerjalan).toBe(0)
    expect(r.pokokTunggakan1).toBe(35000)
    expect(r.dendaTunggakan1).toBe(32000)
    expect(r.totalPremi).toBe(67000)
    expect(r.keterlambatan).toBe('1 tahun, 8 bulan, 8 hari')
    expect(r.jatuhTempoSelanjutnya).toEqual(new Date(2026, 0, 10))
  })
})

// BALIK_NAMA/MUTASI_MASUK: saat bulan prorata tepat 3/6/9, denda mengikuti triwulan prorata (tidak mendahului).
describe('BALIK_NAMA / MUTASI_MASUK — denda ikut triwulan prorata (3/6/9 bulan)', () => {
  const HARI = new Date(2026, 11, 19) // 19 Desember 2026
  const kasus = [
    { due: new Date(2026, 8, 13), label: '3 bulan (97 hari)', prorata: 11000, denda: 8000, total: 54000 },
    { due: new Date(2026, 5, 13), label: '6 bulan', prorata: 19000, denda: 16000, total: 70000 },
    { due: new Date(2026, 2, 13), label: '9 bulan', prorata: 27000, denda: 24000, total: 86000 }
  ] as const

  for (const t of ['BALIK_NAMA', 'MUTASI_MASUK'] as const) {
    for (const k of kasus) {
      it(`${t} ${k.label} → denda prorata-1-kuartal ${k.denda}, total ${k.total}`, () => {
        const r = hitung(t, 'C1', k.due, HARI)
        expect(r.pokokBerjalan).toBe(35000)
        expect(r.pokokProrata).toBe(k.prorata)
        expect(r.dendaBerjalan).toBe(k.denda)
        expect(r.totalPremi).toBe(k.total)
      })
    }
  }

  it('12 bulan aman tetap Q4; 4 bulan non-boundary tidak berubah; prorata 0 bulan tetap Q1', () => {
    const r12 = hitung('BALIK_NAMA', 'C1', new Date(2026, 0, 1), HARI)
    expect(r12.bulanProrata).toBe(12)
    expect(r12.pokokProrata).toBe(35000)
    expect(r12.dendaBerjalan).toBe(32000)
    expect(r12.totalPremi).toBe(102000)

    const r4 = hitung('BALIK_NAMA', 'C1', new Date(2026, 7, 13), HARI)
    expect(r4.bulanProrata).toBe(4)
    expect(r4.pokokProrata).toBe(13700)
    expect(r4.dendaBerjalan).toBe(16000)
    expect(r4.totalPremi).toBe(64700)

    const r0 = hitung('BALIK_NAMA', 'C1', new Date(2026, 11, 13), HARI)
    expect(r0.bulanProrata).toBe(0)
    expect(r0.pokokProrata).toBe(0)
    expect(r0.dendaBerjalan).toBe(8000)
    expect(r0.totalPremi).toBe(43000)
  })

  it('golongan berplafon Rp 100.000 (DP/F): 6 bulan turun ke Q2, 9 bulan tetap ter-cap tarifDendaMaksimal', () => {
    const dp6 = hitung('BALIK_NAMA', 'DP', new Date(2026, 5, 13), HARI)
    expect(dp6.bulanProrata).toBe(6)
    expect(dp6.dendaBerjalan).toBe(70000)

    const f9 = hitung('MUTASI_MASUK', 'F', new Date(2026, 2, 13), HARI)
    expect(f9.bulanProrata).toBe(9)
    expect(f9.dendaBerjalan).toBe(100000)
  })

  it('BALIK_NAMA gap (0,30] jalur geser (prorata [anchor,JTS] >= 12 bln) mempertahankan slot tunggakan penuh', () => {
    const geser = hitung('BALIK_NAMA', 'C1', new Date(2024, 11, 24), HARI)
    expect(geser.pokokProrata).toBe(0)
    expect(geser.bulanProrata).toBe(0)
    expect(geser.pokokTunggakan1).toBe(35000)
    expect(geser.pokokTunggakan2).toBe(35000)
  })
})