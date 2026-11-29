import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import {
  BarcodeImageResponse,
  GenerateBarcodeRequest,
  GenerateBarcodeResponse,
  PrintBarcodeRequest,
  PrintBarcodeResponse,
  ScanBarcodeRequest,
  ScanBarcodeResponse
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class BarcodeService {
  private readonly api = inject(ApiService);

  generateProductBarcode(productId: string, request: GenerateBarcodeRequest): Observable<GenerateBarcodeResponse> {
    return this.api.post<GenerateBarcodeResponse>(`barcode/products/${productId}/generate`, request);
  }

  generateVariantBarcode(productId: string, variantId: string, request: GenerateBarcodeRequest): Observable<GenerateBarcodeResponse> {
    return this.api.post<GenerateBarcodeResponse>(`barcode/products/${productId}/variants/${variantId}/generate`, request);
  }

  getBarcodeImage(productId: string): Observable<BarcodeImageResponse> {
    return this.api.get<BarcodeImageResponse>(`barcode/products/${productId}/image`, { v: Date.now() });
  }

  getVariantBarcodeImage(productId: string, variantId: string): Observable<BarcodeImageResponse> {
    return this.api.get<BarcodeImageResponse>(`barcode/products/${productId}/variants/${variantId}/image`, { v: Date.now() });
  }

  printBarcode(productId: string, request: PrintBarcodeRequest): Observable<PrintBarcodeResponse> {
    return this.api.post<PrintBarcodeResponse>(`barcode/products/${productId}/print`, request);
  }

  scanBarcode(request: ScanBarcodeRequest): Observable<ScanBarcodeResponse> {
    return this.api.post<ScanBarcodeResponse>('barcode/scan', request);
  }
}
