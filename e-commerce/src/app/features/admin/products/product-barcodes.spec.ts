import { Component, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { BarcodeService } from '../../../core/services/barcode.service';
import { ToastService } from '../../../core/services/toast.service';
import { GenerateBarcodeResponse } from '../../../core/models/api.models';
import { ProductBarcodes } from './product-barcodes';

@Component({
  imports: [ReactiveFormsModule, ProductBarcodes],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()">
      <app-product-barcodes
        productId="product-1"
        [variants]="variants"
        (barcodeGenerated)="generated($event)"
        (variantBarcodeGenerated)="variantGenerated($event)">
      </app-product-barcodes>
    </form>
  `
})
class BarcodeHost {
  private readonly fb = inject(FormBuilder);

  readonly form = this.fb.group({});
  readonly variants = [{ id: 'variant-1', name: 'Small', sku: 'SKU-S' }];
  readonly submit = vi.fn();
  readonly generated = vi.fn();
  readonly variantGenerated = vi.fn();
}

describe('ProductBarcodes', () => {
  let fixture: ComponentFixture<BarcodeHost>;
  let host: BarcodeHost;
  let barcodeService: {
    generateProductBarcode: ReturnType<typeof vi.fn>;
    generateVariantBarcode: ReturnType<typeof vi.fn>;
    getBarcodeImage: ReturnType<typeof vi.fn>;
    printBarcode: ReturnType<typeof vi.fn>;
  };

  const response: GenerateBarcodeResponse = {
    barcode: 'PRD12345678',
    barcodeType: 'Code128',
    barcodeImageUrl: 'data:image/png;base64,abc'
  };

  beforeEach(async () => {
    barcodeService = {
      generateProductBarcode: vi.fn().mockReturnValue(of(response)),
      generateVariantBarcode: vi.fn().mockReturnValue(of(response)),
      getBarcodeImage: vi.fn(),
      printBarcode: vi.fn()
    };

    await TestBed.configureTestingModule({
      imports: [BarcodeHost],
      providers: [
        { provide: BarcodeService, useValue: barcodeService },
        {
          provide: ToastService,
          useValue: { success: vi.fn(), error: vi.fn(), info: vi.fn() }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(BarcodeHost);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  function clickButton(label: string): void {
    const button = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((candidate) => candidate.textContent?.trim() === label);
    expect(button).toBeDefined();
    button!.click();
    fixture.detectChanges();
  }

  it('generates a barcode without submitting the surrounding product form', () => {
    clickButton('Generate Barcode');
    clickButton('Generate');

    expect(barcodeService.generateProductBarcode).toHaveBeenCalledWith('product-1', {
      barcodeType: 'Code128',
      autoGenerate: true
    });
    expect(host.submit).not.toHaveBeenCalled();
    expect(host.generated).toHaveBeenCalledWith(response);
    expect(fixture.nativeElement.textContent).toContain(response.barcode);
    const barcodeImage = fixture.nativeElement.querySelector('img[alt="Barcode"]') as HTMLImageElement;
    const barcodeCaption = barcodeImage.nextElementSibling;
    expect(barcodeCaption?.tagName).toBe('FIGCAPTION');
    expect(barcodeCaption?.textContent).toContain(response.barcode);
    expect(fixture.nativeElement.querySelectorAll('form')).toHaveLength(1);
  });

  it('regenerates a barcode from the accessible action without submitting the surrounding form', () => {
    const component = fixture.debugElement.query(By.directive(ProductBarcodes)).componentInstance as ProductBarcodes;
    component.setBarcodeInfo(response.barcode, response.barcodeType, response.barcodeImageUrl, []);
    fixture.detectChanges();

    const regenerate = fixture.nativeElement.querySelector('button[aria-label="Regenerate barcode"]') as HTMLButtonElement;
    expect(regenerate).not.toBeNull();
    regenerate.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Generate New Barcode');
    clickButton('Generate');

    expect(barcodeService.generateProductBarcode).toHaveBeenCalledWith('product-1', {
      barcodeType: 'Code128',
      autoGenerate: true
    });
    expect(host.submit).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).not.toContain('Generate New Barcode');
  });

  it('emits the generated variant barcode so the product form can retain it', () => {
    const component = fixture.debugElement.query(By.directive(ProductBarcodes)).componentInstance as ProductBarcodes;

    component.generateVariantBarcode('variant-1');
    fixture.detectChanges();

    expect(barcodeService.generateVariantBarcode).toHaveBeenCalledWith('product-1', 'variant-1', {
      barcodeType: 'Code128',
      autoGenerate: true
    });
    expect(host.variantGenerated).toHaveBeenCalledWith({
      variantId: 'variant-1',
      result: response
    });
    expect(host.submit).not.toHaveBeenCalled();
  });
});
