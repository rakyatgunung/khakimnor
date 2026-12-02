package com.example.pipertts.data

/**
 * TextItem.kt
 * Data class untuk menyimpan satu baris kosakata atau kalimat.
 * 
 * Catatan: 
 * Field `id` digunakan oleh sistem pemutar audio (playHybrid) di MainActivity
 * untuk menandai apakah audio yang sedang diputar sudah di-cache atau belum.
 */
data class TextItem(
    val id: Int = 0,
    val bidang: String,
    val tema: String,
    val jenis: String,
    val norwegian: String,
    val pronunciation: String,
    val indonesian: String,
)