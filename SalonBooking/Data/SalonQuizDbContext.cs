using System;
using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;

namespace SalonBooking.Data;

public partial class SalonQuizDbContext : DbContext
{
    public SalonQuizDbContext(DbContextOptions<SalonQuizDbContext> options)
        : base(options)
    {
    }

    public virtual DbSet<Answer> Answers { get; set; }

    public virtual DbSet<AnswerService> AnswerServices { get; set; }

    public virtual DbSet<Question> Questions { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Answer>(entity =>
        {
            entity.HasKey(e => e.IdAnswer).HasName("PK__Answers__613ACE9A4B195980");

            entity.Property(e => e.IdAnswer).HasColumnName("id_answer");
            entity.Property(e => e.IdQuestion).HasColumnName("id_question");
            entity.Property(e => e.TextAnswer)
                .HasMaxLength(150)
                .HasColumnName("text_answer");

            entity.HasOne(d => d.IdQuestionNavigation).WithMany(p => p.Answers)
                .HasForeignKey(d => d.IdQuestion)
                .HasConstraintName("FK_Answers_Questions");
        });

        modelBuilder.Entity<AnswerService>(entity =>
        {
            entity.HasKey(e => e.IdLink).HasName("PK__Answer_s__99847A44382E25B5");

            entity.ToTable("Answer_services");

            entity.Property(e => e.IdLink).HasColumnName("id_link");
            entity.Property(e => e.CrmServiceKey).HasColumnName("crm_service_key");
            entity.Property(e => e.IdAnswer).HasColumnName("id_answer");

            entity.HasOne(d => d.IdAnswerNavigation).WithMany(p => p.AnswerServices)
                .HasForeignKey(d => d.IdAnswer)
                .HasConstraintName("FK_AnswerServices_Answers");
        });

        modelBuilder.Entity<Question>(entity =>
        {
            entity.HasKey(e => e.IdQuestion).HasName("PK__Question__2BD92477E5100CFB");

            entity.Property(e => e.IdQuestion).HasColumnName("id_question");
            entity.Property(e => e.StepOrder).HasColumnName("step_order");
            entity.Property(e => e.TextQuestion)
                .HasMaxLength(150)
                .HasColumnName("text_question");
        });

        OnModelCreatingPartial(modelBuilder);
    }

    partial void OnModelCreatingPartial(ModelBuilder modelBuilder);
}
