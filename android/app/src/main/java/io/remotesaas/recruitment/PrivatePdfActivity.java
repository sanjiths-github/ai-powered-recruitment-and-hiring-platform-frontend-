package io.remotesaas.recruitment;

import android.app.Activity;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
import android.widget.Button;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.io.File;

// Native PDF rendering keeps authorized documents on-device; no public viewer service receives them.
public class PrivatePdfActivity extends Activity {
    private PdfRenderer renderer;
    private ParcelFileDescriptor descriptor;
    private File document;
    private int index = 0;
    private ImageView image;
    private TextView label;
    private Button previous, next;
    private Bitmap bitmap;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        LinearLayout layout = new LinearLayout(this); layout.setOrientation(LinearLayout.VERTICAL); layout.setPadding(18, 18, 18, 18); layout.setBackgroundColor(Color.rgb(246,245,240));
        Button close = new Button(this); close.setText("Close document"); close.setOnClickListener(v -> finish()); layout.addView(close);
        label = new TextView(this); label.setTextSize(17); layout.addView(label);
        ScrollView scroll = new ScrollView(this); image = new ImageView(this); image.setAdjustViewBounds(true); scroll.addView(image); layout.addView(scroll, new LinearLayout.LayoutParams(-1, 0, 1));
        LinearLayout controls = new LinearLayout(this); previous = new Button(this); next = new Button(this); previous.setText("Previous page"); next.setText("Next page"); previous.setOnClickListener(v -> { index--; render(); }); next.setOnClickListener(v -> { index++; render(); }); controls.addView(previous); controls.addView(next); layout.addView(controls); setContentView(layout);
        try {
            String name = getIntent().getStringExtra("document"); if (name == null || !name.matches("pdf-[a-f0-9-]{36}\\.pdf")) throw new IllegalArgumentException();
            document = new File(getCacheDir(), name); descriptor = ParcelFileDescriptor.open(document, ParcelFileDescriptor.MODE_READ_ONLY); renderer = new PdfRenderer(descriptor); render();
        } catch (Exception error) { label.setText("This PDF cannot be displayed. Download it to view it in your document editor."); previous.setEnabled(false); next.setEnabled(false); }
    }
    private void render() {
        try (PdfRenderer.Page page = renderer.openPage(index)) {
            int width = Math.min(1600, getResources().getDisplayMetrics().widthPixels - 36);
            int height = Math.min(2600, Math.max(1, page.getHeight() * width / Math.max(1, page.getWidth())));
            Bitmap fresh = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888); fresh.eraseColor(Color.WHITE); page.render(fresh, null, null, PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY); image.setImageBitmap(fresh); if (bitmap != null) bitmap.recycle(); bitmap = fresh;
            label.setText("Page " + (index + 1) + " of " + renderer.getPageCount()); previous.setEnabled(index > 0); next.setEnabled(index + 1 < renderer.getPageCount());
        } catch (Exception error) { label.setText("Unable to render this PDF page."); }
    }
    @Override protected void onDestroy() {
        if (renderer != null) renderer.close(); try { if (descriptor != null) descriptor.close(); } catch (Exception ignored) {}
        if (bitmap != null) bitmap.recycle(); if (document != null) document.delete(); super.onDestroy();
    }
}
