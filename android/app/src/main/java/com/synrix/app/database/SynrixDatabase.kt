package com.synrix.app.database

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import kotlinx.coroutines.flow.Flow

/**
 * Таблица 1: Проекты SYNRIX (`Project`).
 * Поле `nodesData` хранит JSON-строку с координатами и кодом всех нод и их связей.
 * Поле `terminalHistory` хранит историю команд терминала.
 */
@Entity(tableName = "Project")
data class ProjectEntity(
    @PrimaryKey(autoGenerate = true)
    val id: Long = 0L,
    val name: String,
    val lastModified: Long,
    val terminalHistory: String,
    val nodesData: String
)

/**
 * Таблица 2: Настройки ИИ (`AiSettings`).
 * Хранит выбранного провайдера, API-ключ и признак локального режима.
 */
@Entity(tableName = "AiSettings")
data class AiSettingsEntity(
    @PrimaryKey
    val id: Int = 1,
    val providerName: String,
    val apiKey: String,
    val isLocalModel: Boolean
)

/**
 * Таблица 3: Локальные модели ИИ (`LocalModel`).
 * Хранит статус загрузки офлайн-моделей (Phi-3, Llama-3) для плитки "Local AI (Beta)".
 */
@Entity(tableName = "LocalModel")
data class LocalModelEntity(
    @PrimaryKey
    val id: String,
    val modelName: String,
    val isDownloaded: Boolean,
    val sizeLabel: String
)

/**
 * DAO для работы с таблицей проектов `Project`.
 */
@Dao
interface ProjectDao {
    @Query("SELECT * FROM Project ORDER BY lastModified DESC")
    fun observeAllProjects(): Flow<List<ProjectEntity>>

    @Query("SELECT * FROM Project ORDER BY lastModified DESC")
    suspend fun getAllProjectsOnce(): List<ProjectEntity>

    @Query("SELECT * FROM Project WHERE id = :projectId LIMIT 1")
    suspend fun getProjectById(projectId: Long): ProjectEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertProject(project: ProjectEntity): Long

    @Query("DELETE FROM Project WHERE id = :projectId")
    suspend fun deleteProjectById(projectId: Long)
}

/**
 * DAO для работы с таблицей `AiSettings`.
 */
@Dao
interface AiSettingsDao {
    @Query("SELECT * FROM AiSettings WHERE id = 1 LIMIT 1")
    fun observeSettings(): Flow<AiSettingsEntity?>

    @Query("SELECT * FROM AiSettings WHERE id = 1 LIMIT 1")
    suspend fun getSettingsOnce(): AiSettingsEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveSettings(settings: AiSettingsEntity)
}

/**
 * DAO для работы с таблицей загруженных локальных моделей `LocalModel`.
 */
@Dao
interface LocalModelDao {
    @Query("SELECT * FROM LocalModel")
    fun observeModels(): Flow<List<LocalModelEntity>>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsertModel(model: LocalModelEntity)
}

/**
 * Главная база данных Room (`AppDatabase`) с тремя таблицами:
 * `Project`, `AiSettings`, `LocalModel`.
 */
@Database(
    entities = [
        ProjectEntity::class,
        AiSettingsEntity::class,
        LocalModelEntity::class
    ],
    version = 1,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun projectDao(): ProjectDao
    abstract fun aiSettingsDao(): AiSettingsDao
    abstract fun localModelDao(): LocalModelDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getInstance(context: Context): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "synrix_app_database.db"
                )
                    .fallbackToDestructiveMigration()
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
