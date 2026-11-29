import { Component, EventEmitter, inject, Input, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { BarcodeService } from '../../../core/services/barcode.service';
import { ToastService } from '../../../core/services/toast.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { BarcodePrintHistory, GenerateBarcodeRequest, GenerateBarcodeResponse, PrintBarcodeRequest } from '../../../core/models/api.models';
import { Icon } from '../../../shared/components/icon/icon';

@Component({
  selector: 'app-product-barcodes',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Icon],
  template: `
    <div class="space-y-6">
      <div class="admin-card">
        <h3 class="text-lg font-semibold text-ink-900 mb-4">Product Barcode</h3>

        @if (!barcode()) {
          <div class="text-center py-8">
            <p class="text-ink-500 mb-4">No barcode generated for this product</p>
            <button type="button" class="btn-primary" (click)="showGenerateForm.set(true)" [disabled]="generating()">
              <app-icon name="tag" [size]="16" class="mr-2" />
              Generate Barcode
            </button>
          </div>
        } @else {
          <div class="space-y-4">
            <div class="flex items-center justify-between p-4 bg-ink-50 rounded-xl">
              <div>
                <p class="text-sm font-medium text-ink-900">Barcode Type</p>
                <p class="text-lg font-semibold text-ink-900">{{ barcodeType() }}</p>
              </div>
              <div class="flex gap-2">
                <button type="button" class="btn-secondary btn-sm" (click)="regenerateBarcode()" [disabled]="generating()" aria-label="Regenerate barcode" title="Regenerate barcode">
                  <app-icon name="refresh" [size]="14" />
                </button>
                <button type="button" class="btn-primary btn-sm" (click)="showPrintForm.set(true)">
                  Print
                </button>
              </div>
            </div>

            @if (barcodeImageUrl()) {
              <figure class="flex flex-col items-center p-4 bg-white rounded-xl border border-ink-200">
                <img [src]="barcodeImageUrl()" alt="Barcode" class="max-w-full h-auto" />
                <figcaption class="mt-3 text-center font-mono text-lg font-semibold tracking-[0.18em] text-ink-900">
                  {{ barcode() }}
                </figcaption>
              </figure>
            }
          </div>
        }

        @if (showGenerateForm()) {
          <div [formGroup]="generateForm" class="mt-4 p-4 bg-ink-50 rounded-xl">
            <h4 class="font-medium text-ink-900 mb-3">Generate New Barcode</h4>
            <div class="space-y-3">
              <div>
                <label class="block text-sm font-medium text-ink-700 mb-1">Barcode Type</label>
                <select formControlName="barcodeType" class="input">
                  <option value="Code128">Code 128 (Recommended)</option>
                  <option value="Code39">Code 39</option>
                  <option value="EAN13">EAN-13</option>
                  <option value="EAN8">EAN-8</option>
                  <option value="UPC">UPC-A</option>
                  <option value="QRCode">QR Code</option>
                </select>
              </div>
              <div class="flex items-center gap-2">
                <input type="checkbox" formControlName="autoGenerate" id="autoGenerate" class="accent-ink-900" />
                <label for="autoGenerate" class="text-sm text-ink-700">Auto-generate barcode value</label>
              </div>
              <div class="flex gap-2">
                <button type="button" class="btn-primary" (click)="onGenerate()" [disabled]="generating()">
                  {{ generating() ? 'Generating...' : 'Generate' }}
                </button>
                <button type="button" class="btn-secondary" (click)="showGenerateForm.set(false)">Cancel</button>
              </div>
            </div>
          </div>
        }

        @if (showPrintForm()) {
          <div [formGroup]="printForm" class="mt-4 p-4 bg-ink-50 rounded-xl">
            <h4 class="font-medium text-ink-900 mb-3">Print Barcode Labels</h4>
            <div class="space-y-3">
              <div>
                <label class="block text-sm font-medium text-ink-700 mb-1">Quantity</label>
                <input type="number" formControlName="quantity" class="input" min="1" max="100" />
              </div>
              <div class="flex items-center gap-2">
                <input type="checkbox" formControlName="includeVariants" id="includeVariants" class="accent-ink-900" />
                <label for="includeVariants" class="text-sm text-ink-700">Include variant barcodes</label>
              </div>
              <div>
                <label class="block text-sm font-medium text-ink-700 mb-1">Notes (optional)</label>
                <input type="text" formControlName="notes" class="input" placeholder="e.g., Restock labels" />
              </div>
              <div class="flex gap-2">
                <button type="button" class="btn-primary" (click)="onPrint()" [disabled]="printing()">
                  {{ printing() ? 'Generating PDF...' : 'Print Labels' }}
                </button>
                <button type="button" class="btn-secondary" (click)="showPrintForm.set(false)">Cancel</button>
              </div>
            </div>
          </div>
        }
      </div>

      @if (variants.length > 0) {
        <div class="admin-card">
          <h3 class="text-lg font-semibold text-ink-900 mb-4">Variant Barcodes</h3>
          <div class="space-y-3">
            @for (variant of variants; track variant.id) {
              <div class="flex items-center justify-between p-3 bg-ink-50 rounded-lg">
                <div>
                  <p class="font-medium text-ink-900">{{ variant.name }}</p>
                  <p class="text-sm text-ink-500">SKU: {{ variant.sku }}</p>
                  @if (variant.barcode) {
                    <p class="text-xs font-mono text-ink-600 mt-1">{{ variant.barcode }}</p>
                  }
                </div>
                <div class="flex gap-2">
                  @if (!variant.barcode) {
                    <button type="button" class="btn-secondary btn-sm" (click)="generateVariantBarcode(variant.id)" [disabled]="generating()" [attr.aria-label]="'Generate barcode for ' + variant.name" [attr.title]="'Generate barcode for ' + variant.name">
                      <app-icon name="tag" [size]="14" />
                    </button>
                  } @else {
                    <button type="button" class="btn-secondary btn-sm" (click)="regenerateVariantBarcode(variant.id)" [disabled]="generating()" [attr.aria-label]="'Regenerate barcode for ' + variant.name" [attr.title]="'Regenerate barcode for ' + variant.name">
                      <app-icon name="refresh" [size]="14" />
                    </button>
                  }
                </div>
              </div>
            }
          </div>
        </div>
      }

      @if (printHistory().length > 0) {
        <div class="admin-card">
          <h3 class="text-lg font-semibold text-ink-900 mb-4">Print History</h3>
          <div class="space-y-2">
            @for (entry of printHistory(); track entry.id) {
              <div class="flex items-center justify-between p-3 bg-ink-50 rounded-lg text-sm">
                <div>
                  <p class="font-medium text-ink-900">{{ entry.quantity }} labels</p>
                  <p class="text-ink-500">{{ entry.printedAt | date:'medium' }}</p>
                  @if (entry.printedBy) {
                    <p class="text-xs text-ink-400">By: {{ entry.printedBy }}</p>
                  }
                </div>
                @if (entry.notes) {
                  <p class="text-ink-600 italic">{{ entry.notes }}</p>
                }
              </div>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class ProductBarcodes {
  private readonly barcodeService = inject(BarcodeService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  @Input() productId!: string;
  @Input() variants: any[] = [];
  @Input() barcodeValue: string | null = null;
  @Input() barcodeTypeValue: string = 'Code128';
  @Input() barcodeImageUrlValue: string | null = null;
  @Input() printHistoryValue: BarcodePrintHistory[] = [];
  @Output() barcodeGenerated = new EventEmitter<GenerateBarcodeResponse>();
  @Output() variantBarcodeGenerated = new EventEmitter<{
    variantId: string;
    result: GenerateBarcodeResponse;
  }>();

  barcode = signal<string | null>(null);
  barcodeType = signal<string>('Code128');
  barcodeImageUrl = signal<string | null>(null);
  printHistory = signal<BarcodePrintHistory[]>([]);
  showGenerateForm = signal(false);
  showPrintForm = signal(false);
  generating = signal(false);
  printing = signal(false);

  generateForm: FormGroup = this.fb.group({
    barcodeType: ['Code128', Validators.required],
    autoGenerate: [true]
  });

  printForm: FormGroup = this.fb.group({
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(100)]],
    includeVariants: [false],
    notes: ['']
  });

  ngOnInit() {
    // Initialize with input values
    this.barcode.set(this.barcodeValue);
    this.barcodeType.set(this.barcodeTypeValue);
    this.barcodeImageUrl.set(this.barcodeImageUrlValue);
    this.printHistory.set(this.printHistoryValue);

    // If a barcode exists but no image, fetch it from the API
    if (this.barcode() && !this.barcodeImageUrl()) {
      this.barcodeService.getBarcodeImage(this.productId).subscribe({
        next: (res) => {
          this.barcode.set(res.barcode);
          this.barcodeType.set(res.barcodeType);
          this.barcodeImageUrl.set(res.barcodeImageUrl);
        },
        error: () => undefined
      });
    }
  }

  setBarcodeInfo(barcode: string | null, barcodeType: string, barcodeImageUrl: string | null, history: BarcodePrintHistory[]) {
    this.barcode.set(barcode);
    this.barcodeType.set(barcodeType);
    this.barcodeImageUrl.set(barcodeImageUrl);
    this.printHistory.set(history);
  }

  onGenerate() {
    if (this.generateForm.invalid) return;

    this.generating.set(true);
    const request: GenerateBarcodeRequest = this.generateForm.value;

    this.barcodeService.generateProductBarcode(this.productId, request).subscribe({
      next: (response) => {
        this.barcode.set(response.barcode);
        this.barcodeType.set(response.barcodeType);
        this.barcodeImageUrl.set(response.barcodeImageUrl);
        this.showGenerateForm.set(false);
        this.barcodeGenerated.emit(response);
        this.toast.success('Barcode generated successfully');
        this.generating.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.message ?? 'Failed to generate barcode');
        this.generating.set(false);
      }
    });
  }

  regenerateBarcode() {
    this.showGenerateForm.set(true);
  }

  generateVariantBarcode(variantId: string) {
    this.generating.set(true);
    const request: GenerateBarcodeRequest = {
      barcodeType: 'Code128',
      autoGenerate: true
    };

    this.barcodeService.generateVariantBarcode(this.productId, variantId, request).subscribe({
      next: (response) => {
        this.variantBarcodeGenerated.emit({ variantId, result: response });
        this.toast.success('Variant barcode generated successfully');
        this.generating.set(false);
      },
      error: (err) => {
        this.toast.error(err?.error?.message ?? 'Failed to generate variant barcode');
        this.generating.set(false);
      }
    });
  }

  regenerateVariantBarcode(variantId: string) {
    this.generateVariantBarcode(variantId);
  }

  onPrint() {
    if (this.printForm.invalid) return;

    this.printing.set(true);
    const request: PrintBarcodeRequest = this.printForm.value;

    this.barcodeService.printBarcode(this.productId, request).subscribe({
      next: (response) => {
        // Open PDF in new tab
        window.open(response.pdfUrl, '_blank');
        this.showPrintForm.set(false);
        this.toast.success(`${response.totalLabels} labels generated`);
        this.printing.set(false);
        // Refresh print history
      },
      error: (err) => {
        this.toast.error(err?.error?.message ?? 'Failed to generate labels');
        this.printing.set(false);
      }
    });
  }
}
