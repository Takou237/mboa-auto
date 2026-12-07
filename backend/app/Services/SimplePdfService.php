<?php

namespace App\Services;

/**
 * Minimal dependency-free multi-page PDF 1.4 generator (A4, Helvetica / Helvetica-Bold, WinAnsiEncoding).
 */
class SimplePdfService
{
    /** @var array<int, array<int, string>> */
    private array $pages = [[]];
    private int $currentPage = 0;
    private float $y = 790.0;
    private float $pageHeight = 841.89;
    private float $pageWidth = 595.28;
    private float $margin = 42.0;

    public function __construct()
    {
        $this->y = $this->pageHeight - $this->margin;
    }

    public function getY(): float
    {
        return $this->y;
    }

    public function setY(float $y): void
    {
        $this->y = $y;
    }

    public function moveDown(float $dy): void
    {
        $this->y -= $dy;
    }

    public function newPage(float $startY = 790.0): void
    {
        $this->pages[] = [];
        $this->currentPage = count($this->pages) - 1;
        $this->y = $startY;
    }

    public function addText(
        float $x,
        float $y,
        string $text,
        int $size = 10,
        bool $bold = false,
        array $rgb = [0.1, 0.1, 0.1]
    ): void {
        $font = $bold ? 'F2' : 'F1';
        $encoded = $this->encodePdfText($text);
        $r = number_format($rgb[0], 3, '.', '');
        $g = number_format($rgb[1], 3, '.', '');
        $b = number_format($rgb[2], 3, '.', '');
        $this->pages[$this->currentPage][] = sprintf(
            "BT /%s %d Tf %s %s %s rg 1 0 0 1 %.2f %.2f Tm (%s) Tj ET",
            $font,
            $size,
            $r,
            $g,
            $b,
            $x,
            $y,
            $encoded
        );
    }

    public function addRightText(
        float $rightX,
        float $y,
        string $text,
        int $size = 10,
        bool $bold = false,
        array $rgb = [0.1, 0.1, 0.1]
    ): void {
        $approxWidth = $this->estimateWidth($text, $size, $bold);
        $this->addText(max($this->margin, $rightX - $approxWidth), $y, $text, $size, $bold, $rgb);
    }

    public function addLine(
        float $x1,
        float $y1,
        float $x2,
        float $y2,
        float $width = 0.6,
        array $rgb = [0.85, 0.85, 0.85]
    ): void {
        $r = number_format($rgb[0], 3, '.', '');
        $g = number_format($rgb[1], 3, '.', '');
        $b = number_format($rgb[2], 3, '.', '');
        $this->pages[$this->currentPage][] = sprintf(
            "%.2f w %s %s %s RG %.2f %.2f m %.2f %.2f l S",
            $width,
            $r,
            $g,
            $b,
            $x1,
            $y1,
            $x2,
            $y2
        );
    }

    public function addRect(
        float $x,
        float $y,
        float $w,
        float $h,
        array $fillRgb = [0.96, 0.96, 0.97]
    ): void {
        $r = number_format($fillRgb[0], 3, '.', '');
        $g = number_format($fillRgb[1], 3, '.', '');
        $b = number_format($fillRgb[2], 3, '.', '');
        $this->pages[$this->currentPage][] = sprintf(
            "%s %s %s rg %.2f %.2f %.2f %.2f re f",
            $r,
            $g,
            $b,
            $x,
            $y,
            $w,
            $h
        );
    }

    public function addStrokeRect(
        float $x,
        float $y,
        float $w,
        float $h,
        float $lineWidth = 0.6,
        array $strokeRgb = [0.85, 0.87, 0.90]
    ): void {
        $r = number_format($strokeRgb[0], 3, '.', '');
        $g = number_format($strokeRgb[1], 3, '.', '');
        $b = number_format($strokeRgb[2], 3, '.', '');
        $this->pages[$this->currentPage][] = sprintf(
            "%.2f w %s %s %s RG %.2f %.2f %.2f %.2f re S",
            $lineWidth,
            $r,
            $g,
            $b,
            $x,
            $y,
            $w,
            $h
        );
    }

    public function wrapText(string $text, int $maxChars = 52): array
    {
        $text = trim(preg_replace('/\s+/', ' ', $text) ?? '');
        if ($text === '') {
            return ['-'];
        }
        return explode("\n", wordwrap($text, $maxChars, "\n", true));
    }

    public function output(): string
    {
        // Object layout:
        // 1: Catalog
        // 2: Pages
        // 3: Font F1 (Helvetica)
        // 4: Font F2 (Helvetica-Bold)
        // 5..(5 + 2*N - 1): Page + Content stream pairs
        $pageCount = count($this->pages);
        $pageObjIds = [];
        for ($i = 0; $i < $pageCount; $i++) {
            $pageObjIds[] = 5 + ($i * 2);
        }

        $objects = [];
        $objects[] = "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n";
        $kidsStr = implode(' ', array_map(fn ($id) => "{$id} 0 R", $pageObjIds));
        $objects[] = "2 0 obj\n<< /Type /Pages /Kids [{$kidsStr}] /Count {$pageCount} >>\nendobj\n";
        $objects[] = "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n";
        $objects[] = "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n";

        foreach ($this->pages as $i => $cmds) {
            $pageId = 5 + ($i * 2);
            $contentId = $pageId + 1;
            $stream = implode("\n", $cmds);
            $objects[] = sprintf(
                "%d 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 %.2f %.2f] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents %d 0 R >>\nendobj\n",
                $pageId,
                $this->pageWidth,
                $this->pageHeight,
                $contentId
            );
            $objects[] = sprintf(
                "%d 0 obj\n<< /Length %d >>\nstream\n%s\nendstream\nendobj\n",
                $contentId,
                strlen($stream),
                $stream
            );
        }

        $pdf = "%PDF-1.4\n";
        $offsets = [0];
        foreach ($objects as $obj) {
            $offsets[] = strlen($pdf);
            $pdf .= $obj;
        }
        $xrefPos = strlen($pdf);
        $pdf .= "xref\n0 " . (count($objects) + 1) . "\n";
        $pdf .= "0000000000 65535 f \n";
        for ($i = 1; $i <= count($objects); $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }
        $pdf .= "trailer\n<< /Size " . (count($objects) + 1) . " /Root 1 0 R >>\n";
        $pdf .= "startxref\n" . $xrefPos . "\n%%EOF";

        return $pdf;
    }

    private function encodePdfText(string $text): string
    {
        $converted = @iconv('UTF-8', 'WINDOWS-1252//TRANSLIT//IGNORE', $text);
        if ($converted === false) {
            $converted = preg_replace('/[^\x20-\x7E]/', '?', $text) ?? '';
        }
        return str_replace(['\\', '(', ')'], ['\\\\', '\\(', '\\)'], $converted);
    }

    private function estimateWidth(string $text, int $size, bool $bold): float
    {
        $len = function_exists('mb_strlen') ? mb_strlen($text, 'UTF-8') : strlen($text);
        $factor = $bold ? 0.54 : 0.50;
        return $len * $size * $factor;
    }
}
