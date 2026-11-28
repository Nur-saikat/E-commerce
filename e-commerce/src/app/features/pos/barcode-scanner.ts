import { Component, inject, signal, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormControl } from '@angular/forms';
import { BarcodeService } from '../../core/services/barcode.service';
import { ToastService } from '../../core/services/toast.service';
import { ScanBarcodeRequest, ScanBarcodeResponse } from '../../core/models/api.models';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-barcode-scanner',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Icon],
  template: `
    <div class="admin-card">
      <div class="flex items-center gap-3 mb-4">
        <app-icon name="search" [size]="20" class="text-gold-600" />
        <h3 class="text-lg font-semibold text-ink-900">Barcode Scanner</h3>
      </div>

      <form [formGroup]="scanForm" (ngSubmit)="onScan()">
        <div class="flex gap-2">
          <div class="relative flex-1">
            <app-icon name="tag" [size]="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
            <input
              [formControl]="barcode"
              type="text"
              class="input pl-9"
              placeholder="Scan or enter barcode..."
              (keydown.enter)="onScan()"
              autofocus
            />
          </div>
          <button type="submit" class="btn-primary" [disabled]="scanning()">
            <app-icon name="search" [size]="16" />
          </button>
        </div>
      </form>

      @if (scanning()) {
        <div class="mt-3 text-sm text-ink-500">Scanning barcode...</div>
      }

      @if (scannedProduct()) {
        <div class="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl">
          <div class="flex items-start gap-3">
            <img [src]="scannedProduct()!.thumbnailUrl || '/assets/placeholder.png'" [alt]="scannedProduct()!.productName" class="w-16 h-16 rounded-lg object-cover" />
            <div class="flex-1">
              <p class="font-semibold text-ink-900">{{ scannedProduct()!.productName }}</p>
              <p class="text-sm text-ink-600">SKU: {{ scannedProduct()!.sku }}</p>
              <p class="text-sm font-medium text-ink-900 mt-1">\${{ scannedProduct()!.price.toFixed(2) }}</p>
              <p class="text-xs text-ink-500">Stock: {{ scannedProduct()!.stock }}</p>
              @if (scannedProduct()!.variantName) {
                <p class="text-xs text-ink-500">Variant: {{ scannedProduct()!.variantName }}</p>
              }
            </div>
            <button type="button" class="btn-primary btn-sm" (click)="addToCart()">
              Add to Cart
            </button>
          </div>
        </div>
      }

      @if (errorMessage()) {
        <div class="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
          <app-icon name="alert-circle" [size]="14" class="mr-1" />
          {{ errorMessage() }}
        </div>
      }

      <div class="mt-4 text-xs text-ink-500">
        <p><strong>Tips:</strong></p>
        <ul class="list-disc list-inside mt-1 space-y-1">
          <li>Use a barcode scanner gun connected via USB</li>
          <li>Or manually type the barcode and press Enter</li>
          <li>Scanned products will be added to your cart</li>
        </ul>
      </div>
    </div>
  `
})
export class BarcodeScanner {
  private readonly barcodeService = inject(BarcodeService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  // Output event when product is scanned and added to cart
  productScanned = output<ScanBarcodeResponse>();

  scanForm: FormGroup = this.fb.group({
    barcode: ['', Validators.required]
  });

  scanning = signal(false);
  scannedProduct = signal<ScanBarcodeResponse | null>(null);
  errorMessage = signal<string | null>(null);

  get barcode() {
    return this.scanForm.get('barcode') as FormControl;
  }

  onScan() {
    if (this.scanForm.invalid) return;

    const barcodeValue = this.barcode.value.trim();
    if (!barcodeValue) return;

    this.scanning.set(true);
    this.errorMessage.set(null);
    this.scannedProduct.set(null);

    const request: ScanBarcodeRequest = { barcode: barcodeValue };

    this.barcodeService.scanBarcode(request).subscribe({
      next: (response) => {
        this.scannedProduct.set(response);
        this.scanning.set(false);
        this.barcode.setValue('');
        this.barcode.markAsPristine();

        // Auto-focus for next scan
        setTimeout(() => {
          const input = document.querySelector('input[formControlName="barcode"]') as HTMLInputElement;
          if (input) input.focus();
        }, 100);
      },
      error: (err) => {
        this.errorMessage.set(err?.error?.message ?? 'Product not found');
        this.scanning.set(false);
        this.barcode.setValue('');
        this.barcode.markAsPristine();
      }
    });
  }

  addToCart() {
    const product = this.scannedProduct();
    if (!product) return;

    this.productScanned.emit(product);
    this.scannedProduct.set(null);
    this.toast.success(`${product.productName} added to cart`);
  }

  clearError() {
    this.errorMessage.set(null);
  }
}
